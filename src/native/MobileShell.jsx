import React, { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { fetchDashboard } from "@/api/dashboardApi";
import { buildAlerts, countAlerts } from "@/lib/alerts";
import MobileTopBar from "@/native/MobileTopBar";
import BottomDock from "@/native/BottomDock";
import MoreSheet from "@/native/MoreSheet";
import ConfirmSheet from "@/native/ConfirmSheet";
import UpdateGate from "@/native/UpdateGate";
import { SyncSheet } from "@/native/SyncStatus";
import { startOffline, stopOffline } from "@/offline";
import { useSyncState } from "@/offline/useSyncState";
import { summarize } from "@/lib/credit";
import { appReady, clearSummary, publishSummary, setNativeTheme } from "@/native/bridge";
import { listenGoTo } from "@/native/goTo";
import { useSheetDrag } from "@/native/useSheetDrag";

const APP_PATHS = ["/dashboard", "/credit", "/clients", "/products", "/reports", "/contact", "/profile"];
const DIALOG = '.fixed.inset-0 > [role="dialog"]';

// Todo lo que solo existe en la app Android: barra inferior, panel "Más", confirmaciones,
// botón volver, teclado, arranque, widget y enlaces que llegan de fuera. En la web este componente no se monta.
export default function MobileShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const { user, isAuthenticated, isLoadingAuth, authError } = useAuth();
  const { isDark } = useTheme();
  const sync = useSyncState();
  const [moreOpen, setMoreOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);
  const [toast, setToast] = useState(null); // { text, ms }
  const lastBack = useRef(0);
  const moreRef = useRef(false);
  moreRef.current = moreOpen;
  const syncRef = useRef(false);
  syncRef.current = syncOpen;

  const showDock = isAuthenticated && APP_PATHS.includes(pathname);

  useEffect(() => {
    document.documentElement.classList.toggle("has-dock", showDock);
    return () => document.documentElement.classList.remove("has-dock");
  }, [showDock]);

  useEffect(() => {
    setMoreOpen(false);
    setSyncOpen(false);
  }, [pathname]);

  // El logo de arranque se va cuando la primera pantalla ya existe, ni antes (se vería vacía) ni después.
  // Esa primera pantalla sale quieta (is-starting): el logo ya hizo la entrada y repetirla se veía como un tirón.
  // Con un temporizador: mientras Android muestra el logo, el WebView no dibuja y requestAnimationFrame no llega nunca.
  useEffect(() => {
    if (isLoadingAuth) return undefined;
    let timer = 0;
    const check = () => {
      if (document.querySelector('main, [role="main"]')) {
        appReady();
        timer = window.setTimeout(() => document.documentElement.classList.remove("is-starting"), 1200);
      } else timer = window.setTimeout(check, 30);
    };
    check();
    return () => clearTimeout(timer);
  }, [isLoadingAuth]);

  useEffect(() => { setNativeTheme(isDark); }, [isDark]);
  useSheetDrag();

  // Pantalla pedida desde el widget, los accesos del icono o la notificación. Sin sesión, el portero la recuerda y pide entrar.
  useEffect(() => {
    if (isLoadingAuth) return undefined;
    return listenGoTo((path) => navigate(path));
  }, [isLoadingAuth, navigate]);

  // Copia local, cola de cambios y sincronización: arrancan con la sesión y se detienen al cerrarla
  useEffect(() => {
    if (isAuthenticated && user?.id) startOffline(user.id).catch(() => {}); // si falla, doStart ya publica storageUnavailable y la app sigue en modo directo
    else if (!isLoadingAuth) stopOffline();
  }, [isAuthenticated, isLoadingAuth, user?.id]);

  // "Sincronización y actualizaciones" se abre también desde el panel Más
  useEffect(() => {
    const open = () => setSyncOpen(true);
    window.addEventListener("fiao:open-sync", open);
    return () => window.removeEventListener("fiao:open-sync", open);
  }, []);

  // Botón / gesto "volver".
  useEffect(() => {
    const onBack = (e) => {
      if (e.defaultPrevented) return; // ya lo atendió, por ejemplo, la hoja de confirmación
      const stop = () => e.preventDefault();

      // Actualización obligatoria: el botón volver no debe cerrar la pantalla ni la app
      if (document.querySelector("[data-update-mandatory]")) return stop();
      if (moreRef.current) { setMoreOpen(false); return stop(); }
      if (syncRef.current) { setSyncOpen(false); return stop(); }

      // Tutorial abierto: se cierra con Esc.
      if (document.querySelector("[data-tour-overlay]")) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        return stop();
      }
      // Ventanas de Clientes/Productos: primero Esc; si no cierra, se toca el fondo.
      const dialog = document.querySelector(DIALOG);
      if (dialog) {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        setTimeout(() => {
          const still = document.querySelector(DIALOG);
          if (still) still.parentElement?.click();
        }, 60);
        return stop();
      }

      if (isAuthenticated && APP_PATHS.includes(pathname)) {
        // Cuenta de un cliente: se vuelve de donde se abrió (la lista, Clientes o el panel).
        if (pathname === "/credit" && new URLSearchParams(window.location.search).has("client") && window.history.state?.idx > 0) { navigate(-1); return stop(); }
        if (pathname !== "/dashboard") { navigate("/dashboard", { replace: true }); return stop(); }
        // Pantalla principal: hace falta pulsar dos veces para salir.
        if (Date.now() - lastBack.current < 2000) return; // sin stop = cierra la app
        lastBack.current = Date.now();
        setToast({ text: t("Press back again to exit"), ms: 2000 });
        return stop();
      }
      if (!["/", "/login"].includes(pathname)) { window.history.back(); return stop(); }
    };
    window.addEventListener("fiao:back", onBack);
    return () => window.removeEventListener("fiao:back", onBack);
  }, [pathname, isAuthenticated, navigate, t]);

  // Recordatorio diario (notificación de Android) con los mismos avisos de la campana.
  // Se reprograma al abrir la app; al cerrar sesión se cancela.
  const { data: dash, dataUpdatedAt } = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard, staleTime: 60_000, enabled: isAuthenticated });
  useEffect(() => {
    if (isLoadingAuth || authError) return; // con sesión pero sin poder comprobarla no se borra nada
    if (!isAuthenticated) {
      clearSummary(); // el widget no conserva cifras de una cuenta cerrada
      import("@/native/notifications").then((m) => m.cancelReminder()).catch(() => {});
      return;
    }
    if (!dash) return;
    const alerts = (dash.settings?.notifications_enabled ?? true) ? buildAlerts(dash, language) : [];
    import("@/native/notifications")
      .then((m) => m.syncReminder({ ...countAlerts(alerts), language }))
      .catch(() => {});
  }, [isAuthenticated, isLoadingAuth, authError, dash, language]);

  // El widget recibe solo totales de la tienda, y la hora a la que se leyeron del servidor.
  useEffect(() => {
    if (!isAuthenticated || !dash) return;
    const { outstanding, overdue } = summarize(dash.clients, dash.entries);
    const readAt = sync.online || !sync.pulledAt ? dataUpdatedAt : new Date(sync.pulledAt).getTime();
    publishSummary({ outstanding: Math.round(outstanding * 100), overdue: Math.round(overdue * 100), pending: sync.pending, at: readAt, language });
  }, [isAuthenticated, dash, dataUpdatedAt, sync.online, sync.pending, sync.pulledAt, language]);

  // Mensajes cortos que llegan de otras partes de la app: errores al volver del inicio de sesión (native.js), el widget…
  useEffect(() => {
    const onToast = (e) => setToast({ text: t(String(e.detail || "")), ms: 4000 });
    window.addEventListener("fiao:toast", onToast);
    return () => window.removeEventListener("fiao:toast", onToast);
  }, [t]);

  // Cada aviso dura lo suyo: uno nuevo no se va con el reloj del anterior.
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), toast.ms);
    return () => clearTimeout(timer);
  }, [toast]);

  // Teclado: se esconde la barra inferior y el campo activo se mantiene a la vista.
  useEffect(() => {
    const typing = (el) =>
      el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !["checkbox", "radio", "button", "submit", "range"].includes(el.type);
    const root = document.documentElement;
    const onIn = (e) => {
      if (!typing(e.target)) return;
      root.setAttribute("data-kb", "");
      setTimeout(show, 320);
    };
    // La página encoge cuando el teclado termina de subir, que puede ser después de los 320 ms.
    const show = () => typing(document.activeElement) && document.activeElement.scrollIntoView({ block: "center", behavior: "smooth" });
    const onOut = () => setTimeout(() => !typing(document.activeElement) && root.removeAttribute("data-kb"), 80);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    window.addEventListener("resize", show);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
      window.removeEventListener("resize", show);
    };
  }, []);

  return (
    <>
      {showDock && <MobileTopBar onOpenSync={() => setSyncOpen(true)} />}
      {showDock && <BottomDock moreOpen={moreOpen} onMore={() => setMoreOpen((v) => !v)} />}
      {showDock && <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />}
      {showDock && <SyncSheet open={syncOpen} onClose={() => setSyncOpen(false)} />}
      <UpdateGate enabled={isAuthenticated} online={sync.online} />
      <ConfirmSheet />
      {toast?.text && <div role="status" className="fiao-toast">{toast.text}</div>}
    </>
  );
}
