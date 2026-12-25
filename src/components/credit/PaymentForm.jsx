import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addPayment } from "@/api/creditApi";
import { amountProblem, checkPayment, money, parseAmount } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { confirmAction } from "@/native/confirm";
import { useLanguage } from "@/contexts/LanguageContext";
import AmountField from "@/components/credit/AmountField";
import SavedNote from "@/components/credit/SavedNote";
import { muted, yellowButton } from "@/components/shared/styles";
import { confirmHaptic } from "@/native/bridge";

const TYPES = [
  { key: "partial", label: "Partial Payment" },
  { key: "full", label: "Full Payment" },
];

// Registrar un abono o cancelar toda la deuda. Como FiadoForm, se monta con key={cliente}.
export default function PaymentForm({ client, entries, onSettled }) {
  const { t } = useLanguage();
  const [requestKey] = useState(() => createRequestKey());
  const [amountText, setAmountText] = useState("");
  const [type, setType] = useState("partial");
  const [note, setNote] = useState(null);
  const owes = client.balance > 0;

  const save = useMutation({
    mutationKey: ["ledger-write"],
    mutationFn: addPayment,
    onSuccess: (result, { amount, request_id }) => {
      requestKey.clear();
      confirmHaptic();
      setAmountText("");
      setType("partial"); // "pago total" no debe quedarse marcado para la próxima vez
      setNote({
        type: "ok",
        text: result?.status === "queued" ? "Payment of {amount} from {name} saved on this phone. It will be confirmed when it syncs." : "Payment of {amount} registered from {name}.",
        vars: { amount: money(amount), name: client.name },
        id: result?.status === "queued" ? undefined : request_id, // sin confirmar no se afirma cuánto debe
      });
    },
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled,
  });

  const send = (amount, description) => {
    const values = { client_id: client.id, amount, description };
    save.mutate({ ...values, request_id: requestKey.for(values) });
  };

  // Cancelar toda la deuda se confirma siempre, con el nombre y el importe a la vista.
  const payInFull = async () => {
    setNote(null);
    const amount = client.balance;
    const ok = await confirmAction(
      t("Mark {name} as paid? This registers a payment of {amount}.", { name: client.name, amount: money(amount) }),
      { destructive: false }
    );
    if (ok) send(amount, "Payment in full");
  };

  const submit = (e) => {
    e.preventDefault();
    if (type === "full") return payInFull();
    const amount = parseAmount(amountText);
    const problem = amountProblem(amountText) || checkPayment({ amount, balance: client.balance });
    setNote(problem ? { type: "error", text: problem } : null);
    if (!problem) send(amount, "Partial payment");
  };

  if (!owes && !note) return <p data-tour="credit-payment" className="py-6 text-center text-sm" style={muted}>{client.name} {t("has no debt right now.")}</p>;
  return (
    <form data-tour="credit-payment" onSubmit={submit}>
      <h2 className="sr-only">{t("Register Payment")}</h2>
      <fieldset className="mb-4">
        <legend className="sr-only">{t("Payment Type")}</legend>
        <div className="grid grid-cols-2 gap-2">
          {TYPES.map((option) => {
            const active = type === option.key;
            return (
              <label
                key={option.key}
                className="flex min-h-11 cursor-pointer items-center gap-2 px-3 py-2.5 rounded-2xl text-sm font-semibold border transition focus-within:ring-2 focus-within:ring-offset-1 focus-within:ring-[color:var(--focus)]"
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
      <AmountField id="pay-amount" kind="pago" label={t("Amount")} value={type === "full" ? client.balance.toFixed(2) : amountText} onChange={setAmountText} readOnly={type === "full"} balance={client.balance} />
      <button type="submit" disabled={save.isPending || !owes} className="min-h-12 w-full rounded-full text-[0.9375rem] font-bold disabled:opacity-50" style={yellowButton}>
        {save.isPending ? t("Saving...") : t("Register Payment")}
      </button>
      <SavedNote note={note} client={client} entries={entries} />
    </form>
  );
}
