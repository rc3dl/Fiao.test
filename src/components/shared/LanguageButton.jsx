import { useLanguage } from "@/contexts/LanguageContext";

// Botón ESP/ENG. Su nombre accesible empieza por el texto visible: así también funciona al dictar "pulsa ESP".
export default function LanguageButton({ className = "" }) {
  const { language, toggleLanguage, t } = useLanguage();
  const code = language === "es" ? "ESP" : "ENG";
  return (
    <button type="button" onClick={toggleLanguage} aria-label={`${code} · ${t("nav.language")}`} title={t("nav.language")} className={className}>
      {code}
    </button>
  );
}
