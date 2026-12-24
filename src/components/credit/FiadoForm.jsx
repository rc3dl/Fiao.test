import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { addFiado } from "@/api/creditApi";
import { addDays, amountProblem, checkFiado, parseAmount, shortYmd, todayPanama } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { useLanguage } from "@/contexts/LanguageContext";
import Note from "@/components/shared/Note";
import { cardStyle, fieldClass, fieldStyle, labelClass, muted, redButton } from "@/components/shared/styles";

// Anotar un fiado. La pantalla lo monta con key={cliente}: al cambiar de cliente empieza vacío.
// Se manda siempre el cliente que se ve en este formulario.
export default function FiadoForm({ client, limit, settings, onSettled }) {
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
    onSuccess: (result) => {
      requestKey.clear();
      setAmountText("");
      setDescription("");
      setDue("");
      setNote({ type: "ok", text: result?.status === "queued" ? "Credit saved on this phone. It will be confirmed when it syncs." : "Credit registered." });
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
    <form data-tour="credit-new" onSubmit={submit} className="rounded-2xl p-5" style={cardStyle}>
      <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("New Credit (Fiado)")}</h2>
      <label htmlFor="fiado-amount" className={labelClass} style={muted}>{t("Amount (B/.)")}</label>
      <input id="fiado-amount" value={amountText} onChange={(e) => setAmountText(e.target.value)} inputMode="decimal" autoComplete="off" placeholder="0.00"
        className={`${fieldClass} font-semibold mb-3`} style={fieldStyle} />
      <label htmlFor="fiado-desc" className={labelClass} style={muted}>{t("What did they take? (optional)")}</label>
      <input id="fiado-desc" value={description} onChange={(e) => setDescription(e.target.value)} autoComplete="off" placeholder={t("Rice 5 lb, milk 2")}
        className={`${fieldClass} mb-3`} style={fieldStyle} />
      <label htmlFor="fiado-due" className={labelClass} style={muted}>
        {t("Due date (empty =")} {settings.default_due_days} {t("days,")} {shortYmd(addDays(today, settings.default_due_days), locale)})
      </label>
      <input id="fiado-due" type="date" min={today} value={due} onChange={(e) => setDue(e.target.value)} className={`${fieldClass} mb-4`} style={fieldStyle} />
      <button type="submit" disabled={save.isPending} className="w-full py-3 rounded-full font-bold text-sm disabled:opacity-60" style={redButton}>
        {save.isPending ? t("Saving...") : t("Register Credit")}
      </button>
      <Note note={note} />
    </form>
  );
}
