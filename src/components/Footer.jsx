import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { loginLink } from "@/lib/authReturnTo";
import FiaoLogo from "@/components/shared/Logo";
import { IS_NATIVE } from "@/native/useIsNative";

function Logo() {
  return <span className="inline-flex rounded-lg px-3 py-2.5" style={{ backgroundColor: "#B91C1C" }}><FiaoLogo className="h-5" /></span>;
}

export default function Footer() {
  const { t } = useLanguage();
  const { isAuthenticated } = useAuth();
  if (IS_NATIVE) return null;

  // Con sesión se viene a trabajar: basta una línea con la ayuda y lo legal.
  if (isAuthenticated) {
    return (
      <footer className="w-full" style={{ backgroundColor: "#2D2926" }}>
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-4 text-sm text-white/80 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} FIA'O</span>
          <nav aria-label={t("Help and legal")} className="-mx-2 flex flex-wrap">
            {[["/contact", t("nav.contact")], ["/privacy", t("Privacy")], ["/terms", t("Terms")]].map(([to, label]) => (
              <Link key={to} to={to} className="inline-flex min-h-11 items-center px-2 hover:text-white hover:underline">{label}</Link>
            ))}
          </nav>
        </div>
      </footer>
    );
  }

  const productLinks = [
    { to: "/#funciones", label: t("Features") },
    { to: "/#como-funciona", label: t("How it works") },
    { to: "/#android", label: t("Android app") },
    { to: "/#preguntas", label: t("FAQ") },
  ];

  return (
    <footer className="w-full" style={{ backgroundColor: "#2D2926" }}>
      <div className="mx-auto max-w-6xl px-6 py-12 sm:py-14">
        <div className="grid gap-10 border-b border-white/15 pb-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div className="max-w-sm">
            <Link to="/" aria-label="FIA'O, inicio"><Logo /></Link>
            <p className="mt-4 text-sm leading-relaxed text-white/80">
              {t("A clearer way to organize customers, credit, payments, and inventory for small businesses.")}
            </p>
            <Link to="/login" className="mt-2 sm:mt-5 inline-flex items-center gap-1 py-3 sm:py-0 text-sm font-semibold text-[#F9D103] transition hover:underline">
              {t("Sign in to your account")} <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t("Explore")}</h2>
            <ul className="mt-1 sm:mt-3 sm:space-y-1.5">
              {productLinks.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="inline-block py-3 sm:py-1 text-sm text-white/85 transition hover:text-white">{item.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-white">{t("Information")}</h2>
            <ul className="mt-1 sm:mt-3 sm:space-y-1.5">
              <li><Link to={loginLink("/contact")} className="inline-block py-3 sm:py-1 text-sm text-white/85 transition hover:text-white">{t("User support (sign in)")}</Link></li>
              <li><Link to="/privacy" className="inline-block py-3 sm:py-1 text-sm text-white/85 transition hover:text-white">{t("Privacy policy")}</Link></li>
              <li><Link to="/terms" className="inline-block py-3 sm:py-1 text-sm text-white/85 transition hover:text-white">{t("Terms and conditions")}</Link></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-6 text-xs text-white/75 sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} FIA'O. {t("All rights reserved.")}</span>
          <span>{t("Made for small businesses.")}</span>
        </div>
      </div>
    </footer>
  );
}
