import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Moon, Sun } from "lucide-react";
import LanguageButton from "@/components/shared/LanguageButton";
import Logo from "@/components/shared/Logo";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { IS_NATIVE } from "@/native/useIsNative";

// Pantallas de acceso: la tapa de la libreta y, al lado (o debajo, en el teléfono), el formulario.
export default function AuthLayout({ title, subtitle, footer = null, children }) {
  const { t, language } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const es = language === "es";
  const Theme = isDark ? Sun : Moon;
  // En Android no hay portada: "volver" lleva al inicio de sesión.
  const back = IS_NATIVE ? (pathname === "/login" ? null : "/login") : "/";

  return (
    <div className="auth">
      <aside className="auth-cover">
        {IS_NATIVE ? <Logo className="h-9" /> : <Link to="/" className="inline-flex min-h-11 items-center" aria-label={t("FIA'O, inicio")}><Logo className="h-8 lg:h-10" /></Link>}
        <div className="auth-cover-text">
          <p className="font-heading text-[2.5rem] font-bold leading-[1.1] tracking-tight">{es ? "Tus cuentas claras. Tu negocio en orden." : "Clear accounts. A business in order."}</p>
          <p className="mt-5 max-w-sm text-lg leading-relaxed">
            {es
              ? "Accede a FIA'O para llevar el control de tus clientes, fiados, pagos e inventario desde un solo lugar."
              : "Sign in to FIA'O and manage customers, credit, payments, and inventory in one place."}
          </p>
        </div>
      </aside>

      <main className="auth-main">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex min-h-11 items-center justify-between gap-3">
            {back ? (
              <Link to={back} className="btn btn-text -ml-2"><ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("common.back")}</Link>
            ) : <span />}
            <div className="flex items-center gap-1" style={{ color: "var(--text)" }}>
              <LanguageButton className="btn !px-3" />
              <button type="button" onClick={toggleTheme} className="btn !px-3" aria-label={t("nav.toggleTheme")}><Theme className="h-[18px] w-[18px]" aria-hidden="true" /></button>
            </div>
          </div>

          <h1 className="font-heading text-[1.75rem] font-bold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 leading-relaxed" style={{ color: "var(--text-muted)" }}>{subtitle}</p>}
          <div className="mt-7">{children}</div>
          {footer && <div className="auth-links mt-6 flex flex-wrap items-center gap-x-1.5 text-sm" style={{ color: "var(--text-muted)" }}>{footer}</div>}

          <div className="mt-8 flex gap-5 border-t pt-2 text-xs" style={{ borderColor: "var(--rule)", color: "var(--text-muted)" }}>
            <Link to="/privacy" className="inline-flex min-h-11 items-center hover:underline">{es ? "Privacidad" : "Privacy"}</Link>
            <Link to="/terms" className="inline-flex min-h-11 items-center hover:underline">{es ? "Términos" : "Terms"}</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
