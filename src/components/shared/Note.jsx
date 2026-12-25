import { useLanguage } from "@/contexts/LanguageContext";

// Mensaje de éxito o de error de un formulario. note = { type: "ok" | "error", text, vars? } o null.
/** @param {{ note: { type: string, text: string, vars?: Record<string, string> } | null, className?: string, children?: import("react").ReactNode }} props */
export default function Note({ note, className = "mt-3", children = null }) {
  const { t } = useLanguage();
  if (!note) return null;
  const tone = note.type === "ok" ? "ok" : "bad";
  return (
    <p
      role={tone === "ok" ? "status" : "alert"}
      className={`text-sm rounded-xl px-3 py-2 ${className}`}
      style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}
    >
      {t(note.text, note.vars)}{children}
    </p>
  );
}
