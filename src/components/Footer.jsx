import React from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import BrandLogo from "@/components/brand/BrandLogo";
import { useInShell } from "@/components/shell/ShellContext";
import { IS_NATIVE } from "@/native/useIsNative";

// Pie del sitio público. Dentro del shell autenticado y en Android no se muestra.
export default function Footer() {
  const { language } = useLanguage();
  const inShell = useInShell();
  const es = language === "es";
  if (IS_NATIVE || inShell) return null;

  const productLinks = [
    { to: "/#funciones", label: es ? "Funciones" : "Features" },
    { to: "/#como-funciona", label: es ? "Cómo funciona" : "How it works" },
    { to: "/#android", label: es ? "Aplicación Android" : "Android app" },
    { to: "/#preguntas", label: es ? "Preguntas frecuentes" : "FAQ" },
  ];

  return (
    <footer className="fx-footer">
      <div className="fx-container py-12">
        <div className="grid gap-10 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]" style={{ borderBottom: "1px solid rgba(242, 233, 218, 0.18)" }}>
          <div className="max-w-sm">
            <Link to="/" aria-label="FIA'O, inicio" className="inline-flex"><BrandLogo height={36} /></Link>
            <p className="mt-4 text-sm leading-relaxed">
              {es
                ? "Una forma más clara de organizar clientes, fiados, pagos e inventario para pequeños negocios."
                : "A clearer way to organize customers, credit, payments, and inventory for small businesses."}
            </p>
            <Link to="/login" className="mt-5 inline-flex text-sm font-semibold" style={{ color: "#F9D103" }}>
              {es ? "Acceso a tu cuenta" : "Sign in to your account"}
            </Link>
          </div>

          <nav aria-label={es ? "Explora" : "Explore"}>
            <h2 className="text-sm font-semibold">{es ? "Explora" : "Explore"}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {productLinks.map((item) => (
                <li key={item.to}><Link to={item.to}>{item.label}</Link></li>
              ))}
            </ul>
          </nav>

          <nav aria-label={es ? "Información" : "Information"}>
            <h2 className="text-sm font-semibold">{es ? "Información" : "Information"}</h2>
            <ul className="mt-4 space-y-3 text-sm">
              <li><Link to="/login">{es ? "Soporte para usuarios (iniciar sesión)" : "User support (sign in)"}</Link></li>
              <li><Link to="/privacy">{es ? "Política de privacidad" : "Privacy policy"}</Link></li>
              <li><Link to="/terms">{es ? "Términos y condiciones" : "Terms and conditions"}</Link></li>
            </ul>
          </nav>
        </div>

        <div className="flex flex-col gap-2 pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <small>© {new Date().getFullYear()} FIA'O. {es ? "Todos los derechos reservados." : "All rights reserved."}</small>
          <small>{es ? "Hecho para pequeños negocios." : "Made for small businesses."}</small>
        </div>
      </div>
    </footer>
  );
}
