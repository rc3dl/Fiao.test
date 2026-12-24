import { useLanguage } from "@/contexts/LanguageContext";
import { balanceAfter, money } from "@/lib/credit";
import { fieldStyle, muted } from "@/components/shared/styles";

// El importe manda en el formulario: se escribe grande y debajo se ve cómo quedará la cuenta antes de guardar.
export default function AmountField({ id, label, value, onChange, balance, kind, readOnly = false }) {
  const { t } = useLanguage();
  const after = balanceAfter(balance, value, kind);
  return (
    <div className="mb-4">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold" style={{ color: "var(--text)" }}>{label}</label>
      <div className="fiao-field flex items-center gap-2 rounded-2xl border px-4" style={fieldStyle}>
        <span className="text-xl font-bold" style={muted} aria-hidden="true">B/.</span>
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} readOnly={readOnly} inputMode="decimal" enterKeyHint={kind === "pago" ? "done" : "next"} autoComplete="off" placeholder="0.00"
          aria-describedby={`${id}-after`} className="fiao-num fiao-amount h-16 w-full min-w-0 bg-transparent text-3xl font-extrabold tracking-tight" style={{ color: "var(--text)" }} />
      </div>
      <p id={`${id}-after`} className="fiao-num mt-2 text-sm" style={muted}>
        {after === null ? <>{t("Owes now")} <b>{money(balance)}</b></> : <>{t("Will owe")} <b style={{ color: "var(--text)" }}>{money(after)}</b></>}
      </p>
    </div>
  );
}
