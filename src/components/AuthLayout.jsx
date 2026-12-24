import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Moon, Sun } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import LanguageButton from "@/components/shared/LanguageButton";
import Logo from "@/components/shared/Logo";
import { IS_NATIVE } from "@/native/useIsNative";

export default function AuthLayout({ icon: Icon, title, subtitle, footer = null, children }) {
  const { t, language } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const es = language === "es";
  const year = new Date().getFullYear();

  // Android conserva su composición nativa y su panel inferior; solo cambian los métodos de acceso.
  if (IS_NATIVE) {
    return (
      <div className="fiao-auth" role="main">
        <div className="fiao-auth-hero">
          {pathname !== "/login" && (
            <Link to="/login" className="fiao-auth-back" aria-label={t("common.back")}>
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </Link>
          )}
          <Logo className="fiao-auth-logo" />
          <p className="fiao-auth-tagline">{t("Your credit notebook, now digital.")}</p>
        </div>
        <div className="fiao-auth-panel bg-card">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-2xl bg-primary">
              <Icon className="h-6 w-6 text-primary-foreground" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground">{title}</h1>
              {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
          </div>
          {children}
          {footer && <div className="auth-footer mt-6 text-center text-sm text-muted-foreground">{footer}</div>}
        </div>
      </div>
    );
  }

  const highlights = es
    ? ["Clientes y fiados organizados", "Inventario y ventas bajo control", "Informes claros de tu negocio"]
    : ["Organized customers and credit", "Inventory and sales under control", "Clear business reports"];

  return (
    <div className="auth-page relative flex min-h-screen items-center justify-center overflow-x-hidden px-4 py-6 sm:px-6 sm:py-8">
      <div className="auth-card relative mx-auto grid w-full max-w-5xl overflow-hidden rounded-[28px] border shadow-[0_16px_40px_rgba(70,40,8,0.12)] lg:grid-cols-[0.88fr_1.12fr]">
        <aside className="auth-sidebar relative hidden flex-col justify-between overflow-hidden p-10 text-white lg:flex">
          {/* La puntada de la libreta y el aro amarillo de la O del logo */}
          <div aria-hidden="true" className="pointer-events-none absolute -right-28 -top-24 h-72 w-72 rounded-full border-[3rem] border-[#F9D103]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-2.5 rounded-[20px] border-[1.5px] border-dashed border-white/40" />
          <div className="relative">
            <Link to="/" aria-label="FIA'O, inicio">
              <Logo className="h-8" />
            </Link>
          </div>

          <div className="auth-sidebar-content relative max-w-sm">
            <h2 className="auth-sidebar-heading text-4xl font-bold leading-tight tracking-tight">
              {es ? "Tus cuentas claras. Tu negocio en orden." : "Clear accounts. A business in order."}
            </h2>
            <p className="auth-sidebar-copy mt-5 text-sm leading-relaxed text-white">
              {es
                ? "Accede a FIA'O para llevar el control de tus clientes, fiados, pagos e inventario desde un solo lugar."
                : "Sign in to FIA'O and manage customers, credit, payments, and inventory in one place."}
            </p>
            <ul className="auth-sidebar-highlights mt-8 space-y-4">
              {highlights.map((item) => (
                <li key={item} className="flex items-center gap-3 text-sm font-medium text-white">
                  <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-[#F9D103]" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative text-xs text-white/80">© {year} FIA'O</p>
        </aside>

        <main className="auth-main flex min-h-0 items-center px-5 py-7 sm:px-10 sm:py-10 lg:px-12">
          <div className="auth-main-inner mx-auto w-full max-w-md">
            <div className="auth-topbar mb-7 flex items-center justify-between">
              <Link to="/" className="auth-back-link inline-flex items-center gap-2 text-sm font-semibold transition">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                {es ? "Volver al inicio" : "Back to home"}
              </Link>
              <div className="auth-topbar-actions flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="auth-theme-toggle inline-flex h-11 w-11 items-center justify-center rounded-full border transition"
                  aria-label={es ? (isDark ? "Cambiar a tema claro" : "Cambiar a tema oscuro") : (isDark ? "Switch to light theme" : "Switch to dark theme")}
                  title={es ? (isDark ? "Tema claro" : "Tema oscuro") : (isDark ? "Light theme" : "Dark theme")}
                >
                  {isDark
                    ? <Sun className="h-4 w-4" aria-hidden="true" />
                    : <Moon className="h-4 w-4" aria-hidden="true" />}
                </button>
                <LanguageButton className="auth-language-toggle min-h-11 min-w-11 rounded-full border px-3 text-xs font-bold transition" />
              </div>
            </div>

            <Link to="/" aria-label="FIA'O, inicio" className="auth-mobile-logo mb-7 flex justify-center lg:hidden">
              <span className="inline-flex rounded-xl px-4 py-3" style={{ backgroundColor: "#B91C1C" }}><Logo className="h-6" /></span>
            </Link>

            <div className="auth-title-block mb-7 text-center">
              <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
              {subtitle && <p className="mt-2 text-sm">{subtitle}</p>}
            </div>

            <div className="auth-content">{children}</div>

            {footer && <div className="auth-footer mt-6 text-sm leading-relaxed">{footer}</div>}

            <div className="auth-legal mt-7 flex items-center justify-center gap-4 border-t pt-5 text-xs">
              <Link to="/privacy" className="hover:underline">{es ? "Privacidad" : "Privacy"}</Link>
              <span aria-hidden="true">·</span>
              <Link to="/terms" className="hover:underline">{es ? "Términos" : "Terms"}</Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
