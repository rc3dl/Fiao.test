import React, { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import NotificationBell from "@/components/NotificationBell";
import BrandLogo from "@/components/brand/BrandLogo";
import { TourButton, TourMobileItems } from "@/tour/TourButton";
import { ShellProvider } from "@/components/shell/ShellContext";
import { PRIMARY_NAV, SECONDARY_NAV } from "@/components/shell/navModel";

// Shell web autenticado (no se usa en Android: allí manda MobileShell).
// Patrón: Atlassian "navigation system" (barra superior de 56 px, navegación lateral con cabecera,
// cuerpo con scroll y pie, y contenido principal). Tres modos según el ancho del navegador:
//   >= 1280 px  barra lateral completa (se puede contraer a "rail")
//   >= 1024 px  rail de iconos con tooltips (mismo umbral que DESKTOP_MIN_WIDTH del tutorial guiado)
//   <  1024 px  cajón (drawer) abierto desde el botón de menú
const MQ_FULL = "(min-width: 1280px)";
const MQ_RAIL = "(min-width: 1024px)";
const COLLAPSE_KEY = "fiao-sidebar-collapsed";

function readViewportMode() {
  if (typeof window === "undefined" || !window.matchMedia) return "full";
  if (window.matchMedia(MQ_FULL).matches) return "full";
  return window.matchMedia(MQ_RAIL).matches ? "rail" : "drawer";
}

function useViewportMode() {
  const [mode, setMode] = useState(readViewportMode);
  useEffect(() => {
    const queries = [window.matchMedia(MQ_FULL), window.matchMedia(MQ_RAIL)];
    const update = () => setMode(readViewportMode());
    queries.forEach((q) => q.addEventListener("change", update));
    return () => queries.forEach((q) => q.removeEventListener("change", update));
  }, []);
  return mode;
}

function readCollapsed() {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

// En modo rail cada elemento muestra su nombre en un tooltip accesible (Radix) y conserva aria-label.
function WithTooltip({ rail, label, children }) {
  if (!rail) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content side="right" sideOffset={8} className="fx-tooltip">{label}</Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

function NavItem({ item, rail, onNavigate }) {
  const { t } = useLanguage();
  const label = t(item.labelKey);
  return (
    <WithTooltip rail={rail} label={label}>
      <NavLink
        to={item.path}
        end
        className="fx-nav-item"
        aria-label={rail ? label : undefined}
        onClick={onNavigate}
        {...(item.tour ? { "data-tour": item.tour } : {})}
      >
        <item.icon className="h-5 w-5" aria-hidden="true" />
        <span>{label}</span>
      </NavLink>
    </WithTooltip>
  );
}

// Contenido común de la barra lateral y del cajón.
function SidePanel({ rail, drawer = false, onNavigate = () => {}, canCollapse = false, collapsed = false, onToggleCollapse = () => {}, onToggleTheme = () => {}, isDark = false }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const business = user?.store_name || user?.full_name || "";
  const collapseLabel = collapsed ? t("nav.expandMenu") : t("nav.collapseMenu");

  return (
    <>
      <div className="fx-side__head">
        <Link to="/dashboard" onClick={onNavigate} aria-label={t("FIA'O, inicio")} className="inline-flex items-center">
          <BrandLogo variant={rail ? "mark" : "horizontal"} height={rail ? 56 : 32} />
        </Link>
        {drawer && (
          <Dialog.Close asChild>
            <button type="button" className="fx-icon-btn" aria-label={t("common.close")}>
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </Dialog.Close>
        )}
      </div>

      <nav aria-label={t("nav.mainNav")} className="fx-side__body" {...(drawer ? {} : { "data-tour": "nav-links" })}>
        {PRIMARY_NAV.map((item) => (
          <NavItem key={item.key} item={item} rail={rail} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="fx-side__foot">
        <nav aria-label={t("nav.secondaryNav")} className="flex flex-col gap-1">
          {SECONDARY_NAV.map((item) => (
            <NavItem key={item.key} item={item} rail={rail} onNavigate={onNavigate} />
          ))}
        </nav>

        {drawer && (
          <>
            <button type="button" className="fx-nav-item" onClick={onToggleTheme} aria-label={t("nav.toggleTheme")}>
              {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
              <span>{isDark ? t("nav.lightMode") : t("nav.darkMode")}</span>
            </button>
            <div className="fx-tour-items flex flex-col gap-1">
              <TourMobileItems onDone={onNavigate} />
            </div>
          </>
        )}

        {canCollapse && (
          <WithTooltip rail={rail} label={collapseLabel}>
            <button type="button" className="fx-nav-item" onClick={onToggleCollapse} aria-label={rail ? collapseLabel : undefined} aria-pressed={collapsed}>
              {collapsed ? <PanelLeftOpen className="h-5 w-5" aria-hidden="true" /> : <PanelLeftClose className="h-5 w-5" aria-hidden="true" />}
              <span>{collapseLabel}</span>
            </button>
          </WithTooltip>
        )}

        {!rail && business && (
          <div className="fx-account">
            <strong>{business}</strong>
            {user?.email && <small>{user.email}</small>}
          </div>
        )}
      </div>
    </>
  );
}

export default function WebShell() {
  const { t, language, toggleLanguage } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const viewport = useViewportMode();
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const mode = viewport === "full" && collapsed ? "rail" : viewport;
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
    } catch {
      /* el estado del menú es opcional */
    }
  };

  // El cajón se cierra al navegar y al pasar a un ancho en el que ya no se usa.
  useEffect(() => { setDrawerOpen(false); }, [pathname]);
  useEffect(() => { if (viewport !== "drawer") setDrawerOpen(false); }, [viewport]);

  const current = [...PRIMARY_NAV, ...SECONDARY_NAV].find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  const sectionLabel = current ? t(current.labelKey) : "FIA'O";
  const business = user?.store_name || user?.full_name || "";

  const skipToContent = (event) => {
    event.preventDefault();
    const target = document.getElementById("fx-content");
    if (target) {
      target.focus();
      target.scrollIntoView();
    }
  };

  return (
    <ShellProvider value={true}>
      <Tooltip.Provider delayDuration={200}>
        <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
          <div className="fx-shell" data-mode={mode}>
            <a href="#fx-content" className="fx-skip" onClick={skipToContent}>{t("nav.skipToContent")}</a>

            {mode !== "drawer" && (
              <div className="fx-side">
                <SidePanel
                  rail={mode === "rail"}
                  canCollapse={viewport === "full"}
                  collapsed={collapsed}
                  onToggleCollapse={toggleCollapse}
                />
              </div>
            )}

            <div className="fx-main-col">
              <header className="fx-top">
                {mode === "drawer" ? (
                  <>
                    <Dialog.Trigger asChild>
                      <button type="button" className="fx-icon-btn" data-tour="nav-menu" aria-label={t("nav.toggleMenu")}>
                        <Menu className="h-5 w-5" aria-hidden="true" />
                      </button>
                    </Dialog.Trigger>
                    <Link to="/dashboard" aria-label={t("FIA'O, inicio")} className="inline-flex items-center">
                      <BrandLogo height={28} />
                    </Link>
                    <div className="flex-1" />
                  </>
                ) : (
                  <div className="fx-top__ctx">
                    <strong>{sectionLabel}</strong>
                    {business && <small>{business}</small>}
                  </div>
                )}

                <div className="fx-top__actions">
                  <button type="button" className="fx-lang" onClick={toggleLanguage} aria-label={t("nav.language")} title={t("nav.language")}>
                    {language === "es" ? t("ESP") : t("ENG")}
                  </button>
                  <NotificationBell />
                  {mode !== "drawer" && <TourButton />}
                  {mode !== "drawer" && (
                    <button type="button" data-tour="theme-toggle" className="fx-icon-btn" onClick={toggleTheme} aria-label={t("nav.toggleTheme")}>
                      {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </header>

              <div id="fx-content" tabIndex={-1} className="fx-content">
                <Outlet />
              </div>
            </div>
          </div>

          {mode === "drawer" && (
            <Dialog.Portal>
              <Dialog.Overlay className="fx-drawer-overlay" />
              <Dialog.Content className="fx-drawer" aria-describedby={undefined}>
                <Dialog.Title className="fx-visually-hidden">{t("nav.mainNav")}</Dialog.Title>
                <SidePanel drawer rail={false} onNavigate={closeDrawer} onToggleTheme={toggleTheme} isDark={isDark} />
              </Dialog.Content>
            </Dialog.Portal>
          )}
        </Dialog.Root>
      </Tooltip.Provider>
    </ShellProvider>
  );
}
