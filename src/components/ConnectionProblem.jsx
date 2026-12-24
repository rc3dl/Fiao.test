import { WifiOff } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

// Hay una sesión guardada, pero ahora no se puede comprobar. No se cierra: se ofrece reintentar.
export default function ConnectionProblem({ message }) {
  const { checkAppState, logout } = useAuth();
  const { t } = useLanguage();
  return (
    <main className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: "var(--page-bg)" }}>
      <div className="w-full max-w-md rounded-3xl p-8 text-center" style={{ backgroundColor: "var(--white)" }}>
        <WifiOff className="w-10 h-10 mx-auto mb-4" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
        <h1 className="font-bold text-xl mb-2" style={{ color: "var(--text)" }}>{t("We could not open your account")}</h1>
        <p role="alert" className="text-sm mb-2" style={{ color: "var(--text)" }}>{t(message)}</p>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>{t("Your session is still open. You don't need to sign in again.")}</p>
        <button
          type="button"
          onClick={() => checkAppState()}
          className="min-h-11 px-6 py-2.5 rounded-full text-sm font-bold"
          style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}
        >
          {t("Try again")}
        </button>
        <button type="button" onClick={logout} className="block mx-auto mt-4 min-h-11 px-4 text-sm underline" style={{ color: "var(--text-muted)" }}>
          {t("Use another account")}
        </button>
      </div>
    </main>
  );
}
