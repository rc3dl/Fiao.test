import { WifiOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

// Hay una sesión guardada, pero ahora no se puede comprobar. No se cierra: se ofrece reintentar.
export default function ConnectionProblem({ message }) {
  const { checkAppState, logout } = useAuth();
  const { t } = useLanguage();
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="sheet w-full max-w-lg p-7 sm:p-8">
        <WifiOff className="w-7 h-7 mb-4" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
        <h1 className="font-heading font-bold text-xl mb-2" style={{ color: "var(--text)" }}>{t("We could not open your account")}</h1>
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--text)" }}>{t(message)}</p>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>{t("Your session is still open. You don't need to sign in again.")}</p>
        <button
          type="button"
          onClick={() => checkAppState()}
          className="btn btn-primary mr-3"
        >
          {t("Try again")}
        </button>
        <button type="button" onClick={logout} className="btn btn-plain mt-3 sm:mt-0">
          {t("Use another account")}
        </button>
      </div>
    </main>
  );
}
