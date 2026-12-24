import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import SkipLink from "@/components/shell/SkipLink";
import LanguageButton from "@/components/shared/LanguageButton";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import Logo from "@/components/shared/Logo";
import { IS_NATIVE } from "@/native/useIsNative";

const PUBLIC_ITEMS = [
  { target: "#como-funciona", es: "Cómo funciona", en: "How it works" },
  { target: "#funciones", es: "Funciones", en: "Features" },
  { target: "#instalar-android", es: "App Android", en: "Android app" },
  { target: "#preguntas", es: "Preguntas", en: "FAQ" },
];

// Barra de las páginas públicas (portada y legales). Las pantallas internas usan src/components/shell.
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const { language, t } = useLanguage();
  const es = language === "es";
  if (IS_NATIVE) return null;

  const items = isAuthenticated ? [] : PUBLIC_ITEMS;
  const to = (target) => (pathname === "/" ? target : `/${target}`);
  const close = () => setOpen(false);

  return (
    <header className="topbar">
      <SkipLink />
      <nav aria-label={t("Main menu")} className="mx-auto flex h-[4.25rem] max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex min-h-11 flex-shrink-0 items-center" aria-label={t("FIA'O, inicio")}>
          <Logo />
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {items.map((item) => (
            <Link key={item.target} to={to(item.target)} className="cover-btn px-3 !text-sm">{es ? item.es : item.en}</Link>
          ))}
        </div>

        <div className="flex flex-shrink-0 items-center gap-1 sm:gap-2">
          <LanguageButton className="cover-btn px-2" />
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-yellow">{es ? "Ir a mi libreta" : "Go to my notebook"}</Link>
          ) : (
            <>
              <Link to="/login" className="cover-btn hidden px-3 !text-sm sm:inline-flex">{es ? "Iniciar sesión" : "Sign in"}</Link>
              <Link to="/register" className="btn btn-yellow hidden sm:inline-flex">{es ? "Crear cuenta" : "Sign up"}</Link>
              <button type="button" className="cover-btn lg:hidden" onClick={() => setOpen(!open)} aria-label={es ? "Abrir o cerrar menú" : "Open or close menu"} aria-expanded={open}>
                {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
              </button>
            </>
          )}
        </div>
      </nav>

      {open && !isAuthenticated && (
        <div className="topbar-menu flex flex-col gap-0.5 lg:hidden">
          {items.map((item) => (
            <Link key={item.target} to={to(item.target)} onClick={close} className="spine-tab">{es ? item.es : item.en}</Link>
          ))}
          <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
            <Link to="/login" onClick={close} className="btn" style={{ borderColor: "rgba(255,255,255,0.55)", color: "#FFFFFF" }}>{es ? "Iniciar sesión" : "Sign in"}</Link>
            <Link to="/register" onClick={close} className="btn btn-yellow">{es ? "Crear cuenta" : "Sign up"}</Link>
          </div>
        </div>
      )}
    </header>
  );
}
