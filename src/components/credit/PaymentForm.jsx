import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addPayment } from "@/api/creditApi";
import { amountProblem, checkPayment, money, parseAmount } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { confirmAction } from "@/native/confirm";
import { useLanguage } from "@/contexts/LanguageContext";
import Note from "@/components/shared/Note";
import { cardStyle, fieldClass, fieldStyle, labelClass, muted, plainButton, yellowButton } from "@/components/shared/styles";

const TYPES = [
  { key: "partial", label: "Partial Payment" },
  { key: "full", label: "Full Payment" },
];

// Registrar un abono o cancelar toda la deuda. Como FiadoForm, se monta con key={cliente}.
export default function PaymentForm({ client, onSettled }) {
  const { t } = useLanguage();
  const [requestKey] = useState(() => createRequestKey());
  const [amountText, setAmountText] = useState("");
  const [type, setType] = useState("partial");
  const [note, setNote] = useState(null);
  const owes = client.balance > 0;

  const save = useMutation({
    mutationKey: ["ledger-write"],
    mutationFn: addPayment,
    onSuccess: (result) => {
      requestKey.clear();
      setAmountText("");
      setType("partial"); // "pago total" no debe quedarse marcado para la próxima vez
      setNote({ type: "ok", text: result?.status === "queued" ? "Payment saved on this phone. It will be confirmed when it syncs." : "Payment registered." });
    },
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled,
  });

  const send = (amount, description) => {
    const values = { client_id: client.id, amount, description };
    save.mutate({ ...values, request_id: requestKey.for(values) });
  };

  // Cancelar toda la deuda se confirma siempre, con el nombre y el importe a la vista.
  const payInFull = async (description) => {
    setNote(null);
    const amount = client.balance;
    const ok = await confirmAction(
      t("Mark {name} as paid? This registers a payment of {amount}.", { name: client.name, amount: money(amount) }),
      { destructive: false }
    );
    if (ok) send(amount, description);
  };

  const submit = (e) => {
    e.preventDefault();
    if (type === "full") return payInFull("Payment in full");
    const amount = parseAmount(amountText);
    const problem = amountProblem(amountText) || checkPayment({ amount, balance: client.balance });
    setNote(problem ? { type: "error", text: problem } : null);
    if (!problem) send(amount, "Partial payment");
  };

  return (
    <form data-tour="credit-payment" onSubmit={submit} className="rounded-2xl p-5" style={cardStyle}>
      <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("Register Payment")}</h2>
      <label htmlFor="pay-amount" className={labelClass} style={muted}>{t("Payment Amount (B/.)")}</label>
      <input
        id="pay-amount"
        value={type === "full" ? client.balance.toFixed(2) : amountText}
        onChange={(e) => setAmountText(e.target.value)}
        readOnly={type === "full"}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0.00"
        className={`${fieldClass} font-semibold mb-4`}
        style={fieldStyle}
      />
      <fieldset className="mb-4">
        <legend className="text-xs font-semibold mb-2" style={muted}>{t("Payment Type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((option) => {
            const active = type === option.key;
            return (
              <label
                key={option.key}
                className="flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium border transition focus-within:ring-2 focus-within:ring-offset-1 focus-within:ring-[color:var(--focus)]"
                style={{
                  backgroundColor: active ? "var(--warn-bg)" : "var(--white)",
                  borderColor: active ? "#F9D103" : "var(--border-cream)",
                  color: "var(--text)",
                }}
              >
                <input type="radio" name="payment-type" className="sr-only" checked={active} onChange={() => setType(option.key)} />
                <span aria-hidden="true" className="w-4 h-4 flex-shrink-0 rounded-full border-2 flex items-center justify-center" style={{ borderColor: active ? "var(--accent-text)" : "var(--switch-off)" }}>
                  {active && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: "var(--accent-text)" }} />}
                </span>
                {t(option.label)}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" disabled={save.isPending || !owes} className="flex-1 min-h-11 px-2 py-3 rounded-full font-bold text-sm disabled:opacity-50" style={yellowButton}>
          {save.isPending ? t("Saving...") : t("Register Payment")}
        </button>
        <button type="button" onClick={() => payInFull("Marked as paid")} disabled={save.isPending || !owes}
          className="flex-1 min-h-11 px-2 py-3 rounded-full font-bold text-sm border disabled:opacity-50" style={plainButton}>
          {t("Mark as Paid")}
        </button>
      </div>
      {!owes && <p className="text-xs mt-3" style={muted}>{client.name} {t("has no debt right now.")}</p>}
      <Note note={note} />
    </form>
  );
}
