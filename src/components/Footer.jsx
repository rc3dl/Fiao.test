import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { loginLink } from "@/lib/authReturnTo";
import Logo from "@/components/shared/Logo";
import { IS_NATIVE } from "@/native/useIsNative";

// Pie de las páginas públicas (portada y legales).
export default function Footer() {
  const { language, t } = useLanguage();
  const { isAuthenticated } = useAuth();
  const es = language === "es";
  if (IS_NATIVE) return null;

  // Con sesión, la portada lleva al panel: sus secciones no existen y se ofrecen las pantallas de la app.
  const links = [
    ...(isAuthenticated ? [
      { to: "/credit", label: t("nav.credit") },
      { to: "/clients", label: t("nav.clients") },
      { to: "/products", label: t("nav.products") },
      { to: "/contact", label: t("nav.contact") },
    ] : [
      { to: "/#funciones", label: es ? "Funciones" : "Features" },
      { to: "/#instalar-android", label: es ? "App Android" : "Android app" },
      { to: "/#preguntas", label: es ? "Preguntas" : "FAQ" },
      { to: loginLink("/contact"), label: es ? "Soporte (con tu cuenta)" : "Support (signed in)" },
    ]),
    { to: "/privacy", label: es ? "Política de privacidad" : "Privacy policy" },
    { to: "/terms", label: es ? "Términos y condiciones" : "Terms and conditions" },
  ];

  return (
    <footer className="w-full text-white" style={{ backgroundColor: "#2D2926" }}>
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-xs">
          <Link to="/" aria-label={t("FIA'O, inicio")} className="inline-flex min-h-11 items-center">
            <Logo />
          </Link>
          <p className="mt-3 text-sm leading-relaxed text-white/80">
            {es ? "La libreta de fiados de la tienda, ahora en el celular y la computadora." : "The store's credit notebook, now on your phone and computer."}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-x-10 sm:grid-cols-3">
          {links.map((item) => (
            <li key={item.to}><Link to={item.to} className="inline-flex min-h-11 items-center text-sm text-white/90 hover:text-white hover:underline">{item.label}</Link></li>
          ))}
        </ul>
      </div>
      <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-white/75 sm:px-6">© {new Date().getFullYear()} FIA&apos;O</p>
    </footer>
  );
}
