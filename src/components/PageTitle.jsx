import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

const TITLES = {
  "/dashboard": "nav.home",
  "/credit": "nav.credit",
  "/products": "nav.products",
  "/clients": "nav.clients",
  "/reports": "nav.reports",
  "/contact": "nav.contact",
  "/profile": "nav.profile",
  "/login": "nav.login",
  "/register": "auth.register",
  "/forgot-password": "Reset password",
  "/reset-password": "Reset password",
  "/setup": "Your store",
  "/privacy": "Privacy policy",
  "/terms": "Terms and conditions",
};

// Título de la pestaña según la pantalla. Los lectores de pantalla también lo anuncian al navegar,
// porque en una web de una sola página el navegador no avisa de que cambió.
export default function PageTitle() {
  const { pathname } = useLocation();
  const { t, language } = useLanguage();
  const key = TITLES[pathname.replace(/\/+$/, "") || "/"];
  const name = key ? t(key) : "";

  useEffect(() => {
    document.documentElement.lang = language;
    const tagline = language === "en" ? "Track credit, run your business" : "Controla tus fiados y tu negocio";
    document.title = name ? `${name} | FIA'O` : `FIA'O | ${tagline}`;
  }, [name, language]);

  return <p className="sr-only" role="status">{name}</p>;
}
