import { useState } from "react";
import { createPortal } from "react-dom";
import { MessageCircle } from "lucide-react";
import { ReceiptModal } from "@/components/clients/Reminder";
import Note from "@/components/shared/Note";
import { innerCardStyle } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { lastEntry, money } from "@/lib/credit";
import { useUnconfirmed } from "@/lib/useUnconfirmed";

// Aviso de un fiado o un pago guardado, con la deuda que queda.
// La deuda se dice solo cuando el movimiento ya está en la cuenta (sumarla aquí la contaría dos veces al reintentar)
// y el cliente no tiene nada por confirmar en este teléfono.
export default function SavedNote({ note, client, entries }) {
  const { t } = useLanguage();
  const [receipt, setReceipt] = useState("");
  const unconfirmed = useUnconfirmed(client.id);
  const own = entries.filter((e) => e.client_id === client.id);
  const entry = note?.id ? own.find((e) => e.id === note.id) : null;
  const counted = Boolean(entry) && !own.some((e) => e._sync);
  // El saldo de la constancia es el que dejó ese pago: si después hubo otro movimiento, ya no lo es.
  const canConfirm = counted && !unconfirmed && entry.kind === "pago" && lastEntry(own)?.id === entry.id;
  return (
    <>
      <Note note={note}>
        {counted && <> {client.balance > 0 ? t("Now owes {amount}.", { amount: money(client.balance) }) : t("Owes nothing now.")}</>}
      </Note>
      {canConfirm && (
        <button type="button" onClick={() => setReceipt(entry.id)} className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold" style={{ ...innerCardStyle, color: "var(--text)" }}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> {t("Confirm it to the customer")}
        </button>
      )}
      {canConfirm && receipt === entry.id && createPortal(<ReceiptModal client={client} entry={entry} onClose={() => setReceipt("")} />, document.body)}
    </>
  );
}
