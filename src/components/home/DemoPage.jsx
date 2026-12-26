import { Minus, Plus, RotateCcw } from "lucide-react";
import { describeEntry, money } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";

// La hoja de Marisol: se anota aquí y el teléfono de al lado se actualiza.
export default function DemoPage({ demo, className = "" }) {
  const { t, language } = useLanguage();
  const es = language === "es";
  const { marisol, page, add, reset, changed } = demo;
  const payment = Math.min(5, marisol.balance);
  const goods = es ? [["Pan", 1.5], ["Arroz", 3.75]] : [["Bread", 1.5], ["Rice", 3.75]];
  const button = "inline-flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[0.8125rem] font-bold disabled:opacity-50";

  return (
    <section aria-label={es ? "Prueba la libreta" : "Try the notebook"} className={`fiao-stitch rounded-[28px] p-6 text-left ${className}`} style={{ backgroundColor: "var(--surface)", color: "var(--text)", boxShadow: "0 18px 40px rgba(20, 4, 4, 0.36)" }}>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-bold leading-tight">Marisol Vega</h2>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>{t("Owes")}</p>
        </div>
        <p role="status" className="fiao-num text-2xl font-extrabold leading-none tracking-tight"><span className="sr-only">{es ? "Marisol debe " : "Marisol owes "}</span><span className="fiao-marker">{money(marisol.balance)}</span></p>
      </div>

      <ul className="fiao-ruled mt-3 h-[7.5rem] overflow-hidden text-sm">
        {page.slice(0, 3).map((e) => (
          <li key={e.id} className={`flex h-10 items-center justify-between gap-3 ${e.isNew ? "fiao-entry-in" : ""}`}>
            <span className="truncate">{describeEntry(e, t)}</span>
            <span className="fiao-num whitespace-nowrap font-bold" style={{ color: e.kind === "pago" ? "var(--ok-text)" : "var(--text)" }}>{e.kind === "pago" ? "− " : ""}{money(e.amount)}</span>
          </li>
        ))}
      </ul>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {goods.map(([name, amount]) => (
          <button key={name} type="button" onClick={() => add("fiado", amount, name)} className={button} style={{ backgroundColor: "#F9D103", color: "#2D2926" }}>
            <Plus className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> {name}
          </button>
        ))}
        <button type="button" disabled={!(payment > 0)} onClick={() => add("pago", payment, "")} className={button} style={{ backgroundColor: "var(--ok-bg)", color: "var(--ok-text)" }}>
          <Minus className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" /> {es ? "Abono" : "Payment"}
        </button>
      </div>
      <div className="-mb-3 mt-1 flex h-11 items-center justify-center text-xs" style={{ color: "var(--text-muted)" }}>
        {changed ? (
          <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 px-3 font-semibold underline underline-offset-4">
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {es ? "Empezar de nuevo" : "Start over"}
          </button>
        ) : es ? "Anótale algo y mira el teléfono" : "Add something and watch the phone"}
      </div>
    </section>
  );
}
