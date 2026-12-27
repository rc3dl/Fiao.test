import { useLanguage } from "@/contexts/LanguageContext";

const OPTIONS = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
  { value: "zh-Hans", label: "简体中文" },
  { value: "zh-Hant-TW", label: "繁體中文（台灣）" },
];

export default function LanguageButton({ className = "" }) {
  const { language, setLanguage, t } = useLanguage();
  return (
    <select
      value={language}
      onChange={(event) => setLanguage(event.target.value)}
      aria-label={t("nav.language")}
      title={t("nav.language")}
      className={className}
    >
      {OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  );
}
