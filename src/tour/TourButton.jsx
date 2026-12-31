import { useTour } from "@/tour/TourProvider";
import { useLanguage } from "@/contexts/LanguageContext";
import { getHelpTexts } from "@/tour/helpTexts";

const HelpIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </svg>
);

// El botón "?" de la barra superior (escritorio): abre la ayuda de la página, o la práctica si la página no tiene.
export function TourButton() {
  const { canStart, pageHelpAvailable, start } = useTour();
  const { language } = useLanguage();
  const texts = getHelpTexts(language);
  if (!canStart) return null;
  return (
    <button type="button" data-tour="tour-button" onClick={() => start("page")} aria-label={pageHelpAvailable ? texts.pageHelp : texts.learn} aria-haspopup="dialog"
      className="flex h-11 w-11 items-center justify-center rounded-full text-white transition hover:bg-white/10">
      <HelpIcon />
    </button>
  );
}

// La ayuda y la práctica dentro del menú del celular (la hamburguesa).
export function TourMobileItems({ onDone }) {
  const { canStart, pageHelpAvailable, start } = useTour();
  const { language } = useLanguage();
  const texts = getHelpTexts(language);
  if (!canStart) return null;
  const go = (scope) => {
    onDone?.();
    start(scope);
  };
  const cls = "px-4 py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-2 text-white hover:bg-white/10 transition";
  return (
    <>
      {pageHelpAvailable && (
        <button type="button" onClick={() => go("page")} className={cls}>
          <HelpIcon /> {texts.pageHelp}
        </button>
      )}
      <button type="button" onClick={() => go("all")} className={cls}>
        <HelpIcon /> {texts.practiceName}
      </button>
    </>
  );
}

export default TourButton;
