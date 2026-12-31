import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { authClient } from "@/api/authClient";
import { useLanguage } from "@/contexts/LanguageContext";
import { isProfileComplete } from "@/lib/settings";
import { enableTips, hasSeenTour, markTourSeen, isMobileWidth } from "@/tour/tour";
import { helpFor } from "@/tour/helpItems";
import PageHelp from "@/tour/PageHelp";
import Practice from "@/tour/Practice";
import TourOverlay from "@/tour/TourOverlay";

const TourContext = createContext(null);
// Recuerda que el tutorial ya se mostró: en este dispositivo y en la cuenta (así no sale en otro teléfono ni tras reinstalar)
function rememberSeen(userId) {
  markTourSeen(userId);
  authClient.markTourSeen().catch(() => {});
}

const AUTO_START_DELAY = 1200; // da tiempo a que cargue el Dashboard antes de abrir la bienvenida

// La práctica y la ayuda se dibujan fuera del ErrorBoundary de la app: si fallan, se cierran y la app sigue.
class CloseOnError extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Lo que usan los demás componentes: el botón "?" y la fila de Profile.
export function useTour() {
  return useContext(TourContext) ?? { active: false, canStart: false, pageHelpAvailable: false, start() {}, stop() {} };
}

// El "director" del tutorial: abre la práctica (sola la primera vez) y la ayuda de cada página.
export default function TourProvider({ children }) {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState(null); // práctica: { practice: true, path, first } · ayuda: { help: dudas de la página, path, item: la que se tocó }
  const autoTriedUsers = useRef(new Set());
  const autoTimer = useRef(null);
  const opener = useRef(/** @type {Element | null} */ (null)); // quién abrió la ayuda: al cerrarla recupera el foco

  const userId = user?.id;
  const canTour = Boolean(isAuthenticated && isProfileComplete(user));

  const start = useCallback(
    (scope = "all") => {
      if (!canTour) return;
      opener.current = document.activeElement;
      const help = scope === "page" ? helpFor(location.pathname, isMobileWidth(window.innerWidth)) : [];
      setSession(help.length > 0 ? { help, path: location.pathname, item: null } : { practice: true, path: location.pathname, first: scope === "first" });
    },
    [canTour, location.pathname]
  );

  // Cerrar (o terminar): se recuerda que esta persona ya lo vio para no volver a abrirlo sola
  const stop = useCallback(() => {
    setSession(null);
    if (userId) rememberSeen(userId);
  }, [userId]);

  // Mirar la ayuda no cuenta como haber visto el tutorial
  const closeHelp = useCallback(() => {
    setSession(null);
    requestAnimationFrame(() => opener.current instanceof HTMLElement && opener.current.isConnected && opener.current.focus({ preventScroll: true }));
  }, []);

  // Ni la práctica ni la ayuda cambian de página: si la app navega por debajo (el widget, un aviso), se cierran
  useEffect(() => {
    if (session && session.path !== location.pathname) setSession(null);
  }, [session, location.pathname]);

  // Si se cierra la sesión mientras el tutorial está abierto, se cierra también
  useEffect(() => {
    if (session && !canTour) setSession(null);
  }, [session, canTour]);

  // Primera vez: se abre solo en el Dashboard
  useEffect(() => {
    if (isLoadingAuth || !canTour || !userId) return undefined;
    if (location.pathname !== "/dashboard") return undefined;
    if (autoTriedUsers.current.has(userId)) return undefined;

    // Ya lo vio en este dispositivo o en cualquier otro (queda guardado en la cuenta)
    if (user?.tour_seen || hasSeenTour(userId)) {
      autoTriedUsers.current.add(userId);
      if (!user?.tour_seen || !hasSeenTour(userId)) rememberSeen(userId); // sincroniza dispositivo y cuenta
      return undefined;
    }

    autoTimer.current = setTimeout(() => {
      if (document.querySelector("[role=alertdialog]")) return; // primero la actualización; saldrá la próxima vez
      autoTriedUsers.current.add(userId);
      rememberSeen(userId); // se recuerda al abrirse (no al terminar): así no vuelve a salir solo aunque se cierre la app
      enableTips(userId);
      start("first");
    }, AUTO_START_DELAY);
    return () => clearTimeout(autoTimer.current);
  }, [isLoadingAuth, canTour, userId, user?.tour_seen, location.pathname, start]);
  useEffect(() => () => clearTimeout(autoTimer.current), []);

  const value = useMemo(
    () => ({
      active: Boolean(session),
      canStart: canTour,
      pageHelpAvailable: canTour && helpFor(location.pathname).length > 0,
      start,
      stop,
    }),
    [session, canTour, location.pathname, start, stop]
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      {session?.practice && (
        <CloseOnError onError={stop}>
          <Practice onClose={stop} onClients={session.first ? () => { stop(); navigate("/clients"); } : undefined} />
        </CloseOnError>
      )}
      {session?.help && (
        <CloseOnError onError={closeHelp}>
          {session.item ? (
            <TourOverlay key={session.item.id} item={session.item} language={language} onAnother={() => setSession({ ...session, item: null })} onClose={closeHelp} />
          ) : (
            <PageHelp items={session.help} onClose={closeHelp} onPractice={() => start("all")}
              onPick={(id) => setSession({ ...session, item: session.help.find((item) => item.id === id) })} />
          )}
        </CloseOnError>
      )}
    </TourContext.Provider>
  );
}
