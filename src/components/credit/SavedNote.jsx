import { useLanguage } from "@/contexts/LanguageContext";
import Note from "@/components/shared/Note";
import { money } from "@/lib/credit";

// Aviso de un fiado o un pago guardado, con la deuda que queda.
// La deuda se dice solo cuando el movimiento ya está en la cuenta (sumarla aquí la contaría dos veces al reintentar)
// y el cliente no tiene nada por confirmar en este teléfono.
export default function SavedNote({ note, client, entries }) {
  const { t } = useLanguage();
  const counted = Boolean(note?.id) && entries.some((e) => e.id === note.id) && !entries.some((e) => e.client_id === client.id && e._sync);
  return (
    <Note note={note}>
      {counted && <> {client.balance > 0 ? t("Now owes {amount}.", { amount: money(client.balance) }) : t("Owes nothing now.")}</>}
    </Note>
  );
}
