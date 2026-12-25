import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { logReminder } from "@/api/clientsApi";
import Modal from "@/components/shared/Modal";
import Note from "@/components/shared/Note";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { reminderText, waLink } from "@/lib/credit";
import { useLastReminders } from "@/lib/useLastReminders";
import { openExternal } from "@/native/openExternal";

// El mensaje de WhatsApp ya escrito y el botón que lo abre. Enviarlo lo decide siempre la persona.
// Se monta con key={cliente}: el aviso de uno no debe quedarse junto al nombre de otro.
export function ReminderMessage({ client }) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const reminders = useLastReminders();
  const opened = reminders.label(client.id) || (reminders.unknown ? t("We could not check who you already reminded.") : "");
  const [note, setNote] = useState(null);
  const message = reminderText({ name: client.name, balance: client.balance, store: user?.store_name, language });
  const link = waLink(client.phone, message);

  const log = useMutation({
    mutationFn: logReminder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reminders"] }),
    onError: () => setNote({ type: "error", text: "WhatsApp was opened, but the reminder was not saved in your history." }),
  });
  const send = () => {
    setNote(null);
    openExternal(link); // se abre primero para que el navegador no lo bloquee
    log.mutate({ client_id: client.id, message });
  };

  return (
    <div data-tour="clients-reminder" className="rounded-3xl p-4" style={{ backgroundColor: "var(--warn-bg)" }}>
      <p className="rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed break-words" style={{ backgroundColor: "var(--white)", color: "var(--text)" }}>{message}</p>
      {opened && <p className="mt-3 text-xs" style={{ color: "var(--warn-text)" }}>{opened}</p>}
      {link ? (
        <button type="button" onClick={send} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold text-white" style={{ backgroundColor: "var(--btn-solid)" }}>
          <Send className="h-3.5 w-3.5" aria-hidden="true" /> {t("Open in WhatsApp")}
        </button>
      ) : (
        <p className="mt-3 text-sm font-semibold" style={{ color: "var(--warn-text)" }}>{t("Add a phone number to")} {client.name} {t("to send reminders.")}</p>
      )}
      <Note note={note} />
    </div>
  );
}

export function ReminderModal({ client, onClose }) {
  const { t } = useLanguage();
  return (
    <Modal title={`${t("WhatsApp to")} ${client.name}`} onClose={onClose}>
      <ReminderMessage client={client} />
    </Modal>
  );
}
