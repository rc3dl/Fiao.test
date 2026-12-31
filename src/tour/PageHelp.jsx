import { ChevronRight, NotebookPen } from "lucide-react";
import Modal from "@/components/shared/Modal";
import { innerCardStyle } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { getHelpTexts } from "@/tour/helpTexts";

// Lo primero de la ayuda: qué necesitas. Se toca la duda y TourOverlay señala dónde se hace.
/** @param {{ items: { id: string }[], onPick: (id: string) => void, onPractice: () => void, onClose: () => void }} props */
export default function PageHelp({ items, onPick, onPractice, onClose }) {
  const { language } = useLanguage();
  const texts = getHelpTexts(language);
  const row = "fiao-link flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[0.9375rem] font-semibold leading-snug";
  return (
    <Modal title={texts.ask} onClose={onClose}>
      <ul data-page-help="" className="space-y-2">
        {items.map(({ id }) => (
          <li key={id}>
            <button type="button" data-help={id} onClick={() => onPick(id)} className={row} style={{ ...innerCardStyle, color: "var(--text)" }}>
              <span className="min-w-0 flex-1 text-pretty">{texts.items[id].q}</span>
              <ChevronRight className="h-4 w-4 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onPractice} className="mt-4 flex min-h-12 w-full items-center gap-3 border-t-[1.5px] border-dashed px-4 pt-4 text-left text-sm" style={{ borderColor: "var(--border-cream)", color: "var(--text)" }}>
        <NotebookPen className="h-5 w-5 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
        <span><b className="block">{texts.practiceName}</b><span style={{ color: "var(--text-muted)" }}>{texts.practiceAbout}</span></span>
      </button>
    </Modal>
  );
}
