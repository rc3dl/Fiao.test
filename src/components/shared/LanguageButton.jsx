import { ChevronDown, Globe } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_OPTIONS } from "@/lib/languageMetadata";

// pill: botón discreto para el inicio de sesión. Muestra el idioma actual con un icono;
// el <select> nativo sigue encima, invisible, para que el menú y la lectura de pantalla sean los de siempre.
export default function LanguageButton({ className = "", compact = false, pill = false }) {
  const { language, setLanguage, t } = useLanguage();
  const current = LANGUAGE_OPTIONS.find((option) => option.value === language) ?? LANGUAGE_OPTIONS[0];
  const select = (
    <select
      data-testid="language-select"
      value={language}
      onChange={(event) => setLanguage(event.target.value)}
      aria-label={t("nav.language")}
      title={t("nav.language")}
      className={pill ? "absolute inset-0 h-full w-full cursor-pointer opacity-0" : className}
      style={pill ? undefined : {
        backgroundColor: "var(--navbar-pill)",
        color: "#FFFFFF",
      }}
    >
      {LANGUAGE_OPTIONS.map((option) => (
        <option
          key={option.value}
          value={option.value}
          style={{ backgroundColor: "var(--surface)", color: "var(--text)" }}
        >
          {compact ? option.compactLabel : option.label}
        </option>
      ))}
    </select>
  );

  if (!pill) return select;
  return (
    <span className={`relative inline-flex max-w-full shrink-0 items-center gap-1.5 [&:has(:focus-visible)]:outline [&:has(:focus-visible)]:outline-2 [&:has(:focus-visible)]:outline-offset-2 [&:has(:focus-visible)]:outline-[var(--focus)] [&:has(:focus-visible)]:ring-2 [&:has(:focus-visible)]:ring-[var(--focus-halo)] ${className}`}>
      {!compact && <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />}
      <span className="truncate">{current.compactLabel}</span>
      <ChevronDown className="h-4 w-4 shrink-0 opacity-80" aria-hidden="true" />
      {select}
    </span>
  );
}
