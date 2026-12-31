import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_OPTIONS } from "@/lib/languageMetadata";

export default function LanguageButton({ className = "", compact = false }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <select
      data-testid="language-select"
      value={language}
      onChange={(event) => setLanguage(event.target.value)}
      aria-label={t("nav.language")}
      title={t("nav.language")}
      className={className}
      style={{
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
}
