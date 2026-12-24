import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";

// Pantalla de carga a pantalla completa. En Android no se muestra: ya está la presentación animada.
export default function LoadingScreen() {
  const { t } = useLanguage();
  if (IS_NATIVE) return null;
  return (
    <div role="status" className="fixed inset-0 flex items-center justify-center" style={{ backgroundColor: "var(--page-bg)" }}>
      <div aria-hidden="true" className="h-8 w-8 animate-spin rounded-full border-4 motion-reduce:animate-none" style={{ borderColor: "var(--border-cream)", borderTopColor: "var(--cover)" }} />
      <span className="sr-only">{t("Loading...")}</span>
    </div>
  );
}
