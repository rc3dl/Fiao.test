import { useEffect, useRef, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { money } from "@/lib/credit";

// Página de libreta de ejemplo de la portada: se puede anotar y ver cómo cambia la cuenta. No guarda nada.
// Los importes van en centavos, como en la app.
const START = [
  { id: 1, es: "Arroz 5 lb, aceite", en: "Rice 5 lb, oil", cents: 675 },
  { id: 2, es: "Leche y pan", en: "Milk and bread", cents: 420 },
  { id: 3, es: "Abono", en: "Payment", cents: -500 },
];
const TAKEN = [
  { es: "Huevos, una docena", en: "Eggs, one dozen", cents: 295 },
  { es: "Café y azúcar", en: "Coffee and sugar", cents: 350 },
  { es: "Jabón de lavar", en: "Laundry soap", cents: 180 },
];
const PAYMENT = 300;
const SHOWN = 5;

export default function NotebookDemo() {
  const { language } = useLanguage();
  const es = language === "es";
  const [rows, setRows] = useState(START);
  const total = rows.reduce((sum, row) => sum + row.cents, 0);
  const shown = useCountUp(total);
  const add = (row) => setRows((current) => [...current, { ...row, id: current.length + 1 }]);
  const next = TAKEN[rows.filter((r) => r.cents > 0).length % TAKEN.length];

  return (
    <div className="notebook">
      <div className="flex items-baseline justify-between gap-4 border-b pb-3" style={{ borderColor: "#2D2926" }}>
        <p className="font-heading text-lg font-semibold">{es ? "Cuenta de Marisol" : "Marisol's account"}</p>
        <p className="text-[0.8125rem]" style={{ color: "#655D51" }}>{es ? "Ejemplo" : "Example"}</p>
      </div>
      <ul className="notebook-rows">
        {rows.slice(-SHOWN).map((row) => (
          <li key={row.id} className={row.id > START.length ? "notebook-new" : undefined}>
            <span className="min-w-0 truncate">{es ? row.es : row.en}</span>
            <span className="fig font-semibold" style={{ color: row.cents < 0 ? "#0B5A3C" : "#2D2926" }}>
              {row.cents < 0 ? "− " : ""}{money(Math.abs(row.cents) / 100)}
            </span>
          </li>
        ))}
      </ul>
      <div className="flex items-end justify-between gap-4 border-t pt-4" style={{ borderColor: "#2D2926" }}>
        <p className="pb-1 font-semibold">{es ? "Debe" : "Owes"}</p>
        <p className="fig text-[2.5rem] font-bold leading-none tracking-tight sm:text-5xl">
          <span aria-hidden="true" className="marker">{money(shown / 100)}</span>
          <span className="sr-only" role="status">{money(total / 100)}</span>
        </p>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-primary" onClick={() => add(next)}>{es ? "Anotar fiado" : "Add credit"}</button>
        <button type="button" className="btn btn-yellow" disabled={total < PAYMENT} onClick={() => add({ es: "Abono", en: "Payment", cents: -PAYMENT })}>{es ? "Registrar abono" : "Add payment"}</button>
      </div>
    </div>
  );
}

// El total llega contando desde la cifra anterior. Con "reducir movimiento" cambia de una vez.
function useCountUp(target) {
  const [value, setValue] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const from = current.current;
    if (from === target) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setValue(target);
      return undefined;
    }
    let frame = 0;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, Math.max(0, now - start) / 450);
      current.current = Math.round(from + (target - from) * (1 - (1 - progress) ** 3));
      setValue(current.current);
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
