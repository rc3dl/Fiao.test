import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addFiado } from "@/api/creditApi";
import { addDays, amountProblem, checkFiado, money, parseAmount, shortYmd, todayPanama } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { useLanguage } from "@/contexts/LanguageContext";
import AmountField from "@/components/credit/AmountField";
import SavedNote from "@/components/credit/SavedNote";
import { fieldClass, fieldStyle, labelClass, muted, redButton } from "@/components/shared/styles";
import { confirmHaptic } from "@/native/bridge";

// Anotar un fiado. La pantalla lo monta con key={cliente}: al cambiar de cliente empieza vacío.
// Se manda siempre el cliente que se ve en este formulario.
export default function FiadoForm({ client, entries, limit, settings, onSettled }) {
  const { t, locale } = useLanguage();
  const [requestKey] = useState(() => createRequestKey());
  const [amountText, setAmountText] = useState("");
  const [description, setDescription] = useState("");
  const [due, setDue] = useState("");
  const [note, setNote] = useState(null);
  const today = todayPanama();

  const save = useMutation({
    mutationKey: ["ledger-write"],
    mutationFn: addFiado,
    onSuccess: (result, { amount, request_id }) => {
      requestKey.clear();
      confirmHaptic();
      setAmountText("");
      setDescription("");
      setDue("");
      setNote({
        type: "ok",
        text: result?.status === "queued" ? "Credit of {amount} for {name} saved on this phone. It will be confirmed when it syncs." : "Credit of {amount} registered for {name}.",
        vars: { amount: money(amount), name: client.name },
        id: result?.status === "queued" ? undefined : request_id, // sin confirmar no se afirma cuánto debe
      });
    },
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled, // también si falla: la respuesta pudo perderse y el fiado estar guardado
  });

  const submit = (e) => {
    e.preventDefault();
    const amount = parseAmount(amountText);
    const problem =
      amountProblem(amountText) ||
      checkFiado({ amount, balance: client.balance, limit, autoBlock: settings.auto_block }) ||
      (due && due < today ? "The due date can't be in the past." : "");
    setNote(problem ? { type: "error", text: problem } : null);
    if (problem) return;
    const values = { client_id: client.id, amount, description, due_date: due };
    save.mutate({ ...values, request_id: requestKey.for(values) });
  };

  return (
    <form data-tour="credit-new" onSubmit={submit}>
      <h2 className="sr-only">{t("New Credit (Fiado)")}</h2>
      <AmountField id="fiado-amount" kind="fiado" label={t("Amount")} value={amountText} onChange={setAmountText} balance={client.balance} />
      <label htmlFor="fiado-desc" className={labelClass} style={muted}>{t("What did they take? (optional)")}</label>
      <input id="fiado-desc" value={description} onChange={(e) => setDescription(e.target.value)} autoComplete="off" enterKeyHint="done" placeholder={t("Rice 5 lb, milk 2")}
        className={`${fieldClass} mb-4`} style={fieldStyle} />
      <label htmlFor="fiado-due" className={labelClass} style={muted}>
        {t("Due date (empty =")} {settings.default_due_days} {t("days,")} <span className="whitespace-nowrap">{shortYmd(addDays(today, settings.default_due_days), locale)})</span>
      </label>
      <input id="fiado-due" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} className={`${fieldClass} mb-5`} style={fieldStyle} />
      <button type="submit" disabled={save.isPending} className="min-h-12 w-full rounded-full text-[0.9375rem] font-bold disabled:opacity-60" style={redButton}>
        {save.isPending ? t("Saving...") : t("Register Credit")}
      </button>
      <SavedNote note={note} client={client} entries={entries} />
    </form>
  );
}
