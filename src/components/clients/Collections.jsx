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
    <div data-tour="clients-reminder" className="mt-6 p-5 rounded-2xl" style={{ backgroundColor: "var(--warn-bg)" }}>
      <h2 className="font-bold text-sm mb-1" style={{ color: "var(--text)" }}>{t("Payment reminder ready")}</h2>
      <p className="text-sm mb-3 break-words" style={{ color: "var(--text)" }}>{t("WhatsApp to")} {client.name}: &quot;{message}&quot;</p>
      {link ? (
        <button type="button" onClick={send} className="min-h-11 inline-flex items-center gap-2 px-5 rounded-full text-sm font-bold text-white" style={{ backgroundColor: "var(--btn-solid)" }}>
          <Send className="w-3.5 h-3.5" aria-hidden="true" /> {t("Open in WhatsApp")}
        </button>
      ) : (
        <p className="text-xs font-semibold" style={{ color: "var(--warn-text)" }}>{t("Add a phone number to")} {client.name} {t("to send reminders.")}</p>
      )}
      <Note note={note} />
    </div>
  );
}

// Los que más urge cobrar. Tocar uno prepara su recordatorio.
export function CollectionsCard({ debtors, selectedId, onSelect }) {
  const { t } = useLanguage();
  return (
    <div data-tour="clients-collections" className="min-w-0 rounded-3xl p-6 h-fit" style={{ backgroundColor: "var(--white)", boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
      <h2 className="font-bold text-lg mb-2" style={{ color: "var(--text)" }}>{t("Friendly Collections")}</h2>
      <p className="text-sm mb-4" style={muted}>{t("Keep track of pending payments and send friendly reminders — no awkward conversations.")}</p>
      {debtors.length === 0 ? (
        <p className="text-sm" style={muted}>{t("Nobody owes you right now. 🎉")}</p>
      ) : (
        <div className="space-y-2">
          {debtors.slice(0, 5).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={selectedId === c.id}
              onClick={() => onSelect(c.id)}
              className="w-full text-left p-3 rounded-xl"
              style={{ backgroundColor: "var(--surface)", border: `2px solid ${selectedId === c.id ? "#F9D103" : "var(--border-cream)"}` }}
            >
              <span className="flex justify-between items-center gap-3">
                <span className="min-w-0 text-sm font-semibold break-words" style={{ color: "var(--text)" }}>{c.name}</span>
                <span className="text-sm font-bold whitespace-nowrap" style={{ color: "var(--accent-text)" }}>{money(c.balance)}</span>
              </span>
              <span className="block text-xs mt-0.5" style={{ color: c.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>{pendingFor(c, t)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
