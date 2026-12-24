import { useLanguage } from "@/contexts/LanguageContext";

// Aviso de error (o de éxito) de las pantallas de acceso. El lector de pantalla lo lee al aparecer.
/** @param {{ children?: string | null, tone?: "error" | "ok" }} props */
export default function AuthMessage({ children, tone = "error" }) {
  const { t } = useLanguage();
  if (!children) return null;
  const ok = tone === "ok";
  return (
    <p
      role={ok ? "status" : "alert"}
      className="mb-4 p-3 rounded-lg text-sm"
      style={{ backgroundColor: ok ? "var(--ok-bg)" : "var(--bad-bg)", color: ok ? "var(--ok-text)" : "var(--bad-text)" }}
    >
      {t(children)}
    </p>
  );
}
