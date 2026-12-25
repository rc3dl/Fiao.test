import { useLanguage } from "@/contexts/LanguageContext";

// Pantalla de carga a pantalla completa. Al abrir la app de Android la tapa el logo de arranque.
export default function LoadingScreen() {
  const { t } = useLanguage();
  return (
    <div role="status" className="fixed inset-0 flex items-center justify-center" style={{ backgroundColor: "var(--page-bg)" }}>
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-4 border-white/30 border-t-white" />
      <span className="sr-only">{t("Loading...")}</span>
    </div>
  );
}
