import { useEffect, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getPracticeTexts } from "@/tour/practiceTexts";
import { hasTip, removeTip } from "@/tour/tour";
import { useTour } from "@/tour/TourProvider";

// Consejo breve la primera vez que se usa una pantalla. Va en la página, no encima: no tapa ni bloquea nada.
// Se da por visto cuando de verdad se ve (puede estar más abajo) y no vuelve a salir.
/** @param {{ id: string, className?: string, page?: boolean }} props */
export default function FirstTip({ id, className = "", page = true }) {
  const { user } = useAuth();
  const { language } = useLanguage();
  const { start } = useTour();
  const text = getPracticeTexts(language);
  const [open, setOpen] = useState(() => hasTip(user?.id, id));
  const box = useRef(/** @type {HTMLElement | null} */ (null));

  useEffect(() => {
    if (!open || !box.current) return undefined;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && removeTip(user?.id, id), { threshold: 0.6 });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [open, user?.id, id]);

  if (!open) return null;
  const button = "min-h-11 rounded-full px-3 text-sm font-bold";
  return (
    <aside ref={box} data-first-tip={id} className={`rounded-3xl px-4 pb-1.5 pt-4 ${className}`} style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
      <p className="flex gap-2.5 text-pretty text-sm font-medium leading-relaxed">
        <Lightbulb className="mt-0.5 h-5 w-5 flex-shrink-0" aria-hidden="true" /> {text.tips[id]}
      </p>
      <div className="flex justify-end gap-1">
        {page && <button type="button" onClick={() => { setOpen(false); start("page"); }} className={button}>{text.seePage}</button>}
        <button type="button" onClick={() => setOpen(false)} className={button}>{text.gotIt}</button>
      </div>
    </aside>
  );
}
