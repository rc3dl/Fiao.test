import { useLanguage } from "@/contexts/LanguageContext";

const OPTIONS = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
  { value: "zh-Hans", label: "简体中文" },
  { value: "zh-Hant-TW", label: "繁體中文（台灣）" },
];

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
      {OPTIONS.map((option) => (
        <option
          key={option.value}
          value={option.value}
          style={{ backgroundColor: "var(--surface)", color: "var(--text)" }}
        >
          {compact && option.value === "zh-Hant-TW" ? "繁體中文" : option.label}
        </option>
      ))}
    </select>
  );
}
