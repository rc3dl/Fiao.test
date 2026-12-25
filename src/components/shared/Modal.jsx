import { useRef } from "react";
import { X } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useDialog } from "@/lib/useDialog";

// Ventana para crear o editar algo. En Android, index.css la convierte en una hoja inferior.
// busy: mientras se guarda no se puede cerrar, para no perder el resultado.
/** @param {{ title: string, onClose: () => void, busy?: boolean, children: import("react").ReactNode }} props */
export default function Modal({ title, onClose, busy = false, children }) {
  const { t } = useLanguage();
  const close = () => !busy && onClose();
  const box = useDialog({ onClose: close });
  const pressed = useRef(false); // arrastrar una selección de texto hasta fuera no debe cerrar la ventana

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.55)" }}
      onMouseDown={(e) => { pressed.current = e.target === e.currentTarget; }}
      onClick={(e) => e.target === e.currentTarget && (pressed.current || e.detail === 0) && close()}
    >
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        data-busy={busy ? "" : undefined}
        tabIndex={-1}
        className="w-full max-w-md rounded-2xl p-6 max-h-[90vh] overflow-y-auto outline-none"
        style={{ backgroundColor: "var(--surface)", boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <h2 className="min-w-0 break-words font-bold text-xl" style={{ color: "var(--text)" }}>{title}</h2>
          <button type="button" onClick={close} aria-label={t("Close")} className="-mr-2 -mt-2 h-11 w-11 flex-shrink-0 rounded-full flex items-center justify-center" style={{ color: "var(--text-muted)" }}>
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
