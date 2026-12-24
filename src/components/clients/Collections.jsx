import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { logReminder } from "@/api/clientsApi";
import Note from "@/components/shared/Note";
import { muted } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, pendingFor, reminderText, waLink } from "@/lib/credit";
import { openExternal } from "@/native/openExternal";

// Recordatorio de WhatsApp para la persona elegida en "Friendly Collections".
export function ReminderCard({ client }) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [note, setNote] = useState(null);
  const message = reminderText({ name: client.name, balance: client.balance, store: user?.store_name, language });
  const link = waLink(client.phone, message);

  const log = useMutation({
    mutationFn: logReminder,
    onError: () => setNote({ type: "error", text: "WhatsApp was opened, but the reminder was not saved in your history." }),
  });
  const send = () => {
    setNote(null);
    openExternal(link); // se abre primero para que el navegador no lo bloquee
    log.mutate({ client_id: client.id, message });
  };

  return (
    <section data-tour="clients-reminder" className="sheet p-5">
      <h2 className="mb-2 font-heading text-lg font-semibold">{t("Payment reminder ready")}</h2>
      <p className="mb-4 text-sm leading-relaxed" style={{ overflowWrap: "anywhere" }}>{t("WhatsApp to")} {client.name}: &quot;{message}&quot;</p>
      {link ? (
        <button type="button" onClick={send} className="btn btn-yellow w-full">
          <Send className="h-4 w-4" aria-hidden="true" /> {t("Open in WhatsApp")}
        </button>
      ) : (
        <p className="text-sm font-semibold" style={{ color: "var(--warn-text)" }}>{t("Add a phone number to")} {client.name} {t("to send reminders.")}</p>
      )}
      <Note note={note} />
    </section>
  );
}

// Los que más urge cobrar. Tocar uno prepara su recordatorio.
export function CollectionsCard({ debtors, selectedId, onSelect }) {
  const { t } = useLanguage();
  return (
    <section data-tour="clients-collections" className="min-w-0">
      <h2 className="border-b pb-2 font-heading text-lg font-semibold" style={{ borderColor: "var(--text)" }}>{t("Friendly Collections")}</h2>
      {debtors.length === 0 ? (
        <p className="py-4 text-sm" style={muted}>{t("Nobody owes you right now.")}</p>
      ) : (
        <div className="ruled">
          {debtors.slice(0, 5).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={selectedId === c.id}
              onClick={() => onSelect(c.id)}
              className={`block min-h-11 w-full px-2 py-2.5 text-left ${selectedId === c.id ? "" : "row-link"}`}
              style={selectedId === c.id ? { backgroundColor: "var(--warn-bg)" } : undefined}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate text-[0.9375rem] font-semibold">{c.name}</span>
                <span className="fig text-[0.9375rem] font-semibold">{money(c.balance)}</span>
              </span>
              <span className="block text-[0.8125rem]" style={{ color: c.overdue > 0 ? "var(--bad-text)" : selectedId === c.id ? "var(--warn-text)" : "var(--text-muted)" }}>{pendingFor(c, t)}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
