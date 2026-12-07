import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import BrandLogo from "@/components/brand/BrandLogo";
import { useInShell } from "@/components/shell/ShellContext";
import { IS_NATIVE } from "@/native/useIsNative";

// Encabezado del sitio PÚBLICO (landing y páginas legales).
// El espacio autenticado de la web usa WebShell: dentro de él este componente no dibuja nada.
// Los ids de ancla se conservan; "Ayuda" apunta a las preguntas frecuentes.
const PUBLIC_ITEMS = [
  { target: "#inicio", es: "Qué es FIA'O", en: "What is FIA'O" },
  { target: "#funciones", es: "Funciones", en: "Features" },
  { target: "#como-funciona", es: "Cómo funciona", en: "How it works" },
  { target: "#preguntas", es: "Ayuda", en: "Help" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const inShell = useInShell();
  const es = language === "es";

  const publicTarget = (target) => (target.startsWith("#") && location.pathname !== "/" ? `/${target}` : target);

  if (IS_NATIVE || inShell) return null;

  return (
    <header className="fx-site-header">
      <div className="fx-container flex h-16 items-center justify-between gap-3">
        <Link to={isAuthenticated ? "/dashboard" : "/"} aria-label={t("FIA'O, inicio")} className="inline-flex flex-shrink-0 items-center">
          <BrandLogo height={36} />
        </Link>

        {!isAuthenticated && (
          <nav aria-label={es ? "Secciones de la página" : "Page sections"} className="fx-site-nav">
            {PUBLIC_ITEMS.map((item) => (
              <Link key={item.target} to={publicTarget(item.target)} className="fx-site-link">
                {es ? item.es : item.en}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleLanguage} className="fx-lang" aria-label={t("nav.language")} title={t("nav.language")}>
            {es ? "ESP" : "ENG"}
          </button>

          {isAuthenticated ? (
            <>
              <button type="button" onClick={toggleTheme} className="fx-icon-btn" aria-label={t("nav.toggleTheme")}>
                {isDark ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
              </button>
              <Link to="/dashboard" className="fx-btn fx-btn--primary">{es ? "Ir al panel" : "Go to dashboard"}</Link>
            </>
          ) : (
            <>
              <Link to="/login" className="fx-btn fx-btn--quiet hidden sm:inline-flex">{es ? "Iniciar sesión" : "Sign in"}</Link>
              <Link to="/register" className="fx-btn fx-btn--primary hidden sm:inline-flex">{es ? "Crear cuenta" : "Sign up"}</Link>
              <button
                type="button"
                className="fx-icon-btn fx-site-burger"
                onClick={() => setOpen(!open)}
                aria-label={es ? "Abrir menú" : "Open menu"}
                aria-expanded={open}
                aria-controls="fx-site-panel"
              >
                {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </button>
            </>
          )}
        </div>
      </div>

      {open && !isAuthenticated && (
        <div id="fx-site-panel" className="fx-site-panel">
          <div className="fx-container flex flex-col gap-1 py-3">
            {PUBLIC_ITEMS.map((item) => (
              <Link key={item.target} to={publicTarget(item.target)} onClick={() => setOpen(false)} className="fx-site-link">
                {es ? item.es : item.en}
              </Link>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-3">
              <Link to="/login" onClick={() => setOpen(false)} className="fx-btn fx-btn--secondary">{es ? "Iniciar sesión" : "Sign in"}</Link>
              <Link to="/register" onClick={() => setOpen(false)} className="fx-btn fx-btn--primary">{es ? "Crear cuenta" : "Sign up"}</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
