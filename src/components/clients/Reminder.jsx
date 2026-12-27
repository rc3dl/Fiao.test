import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { logReminder } from "@/api/clientsApi";
import { fetchLedger } from "@/api/creditApi";
import Modal from "@/components/shared/Modal";
import Note from "@/components/shared/Note";
import Switch from "@/components/shared/Switch";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { accountText, receiptText, reminderText, waLink } from "@/lib/credit";
import { useLastReminders } from "@/lib/useLastReminders";
import { useUnconfirmed } from "@/lib/useUnconfirmed";
import { openExternal } from "@/native/openExternal";
import { useSyncState } from "@/offline/useSyncState";

// Un mensaje de WhatsApp ya escrito, a quién va y el botón que lo abre. Enviarlo lo decide siempre la persona.
//   message = "" mientras no está listo: el botón espera | onOpen = después de abrir WhatsApp
/** @param {{ client: any, message: string, onOpen?: () => void, children?: import("react").ReactNode, [key: string]: any }} props */
function WhatsAppMessage({ client, message, onOpen, children, ...props }) {
  const { t } = useLanguage();
  const link = waLink(client.phone, message);
  const send = () => {
    openExternal(link); // se abre primero para que el navegador no lo bloquee
    onOpen?.();
  };
  return (
    <div {...props} className="rounded-3xl p-4" style={{ backgroundColor: "var(--warn-bg)" }}>
      {client.phone && <p className="mb-2 break-words text-xs font-semibold" style={{ color: "var(--warn-text)" }}>{t("To: {name} · {phone}", { name: client.name, phone: client.phone })}</p>}
      {message && <p data-message className="whitespace-pre-line rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed break-words" style={{ backgroundColor: "var(--white)", color: "var(--text)" }}>{message}</p>}
      {children}
      {link ? (
        <button type="button" onClick={send} disabled={!message} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-bold text-white disabled:opacity-60" style={{ backgroundColor: "var(--btn-solid)" }}>
          <Send className="h-3.5 w-3.5" aria-hidden="true" /> {t("Open in WhatsApp")}
        </button>
      ) : (
        <p className="mt-3 text-sm font-semibold" style={{ color: "var(--warn-text)" }}>{t("Add a phone number to")} {client.name} {t("to send it by WhatsApp.")}</p>
      )}
    </div>
  );
}

// Recordatorio de cobro: el total o, si la persona lo pide, también los últimos movimientos.
// Se monta con key={cliente}: el aviso de uno no debe quedarse junto al nombre de otro.
export function ReminderMessage({ client }) {
  const { t, language, locale } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const reminders = useLastReminders();
  const opened = reminders.label(client.id) || (reminders.unknown ? t("We could not check who you already reminded.") : "");
  const [note, setNote] = useState(null);
  const [detailed, setDetailed] = useState(false); // cada vez se decide de nuevo: las compras son cosa del cliente
  const unconfirmed = useUnconfirmed(client.id);
  const { online } = useSyncState(); // en Android sin conexión se lee la copia del teléfono
  // El detalle y su total salen de una misma lectura, hecha al pedirlo.
  const ledger = useQuery({ queryKey: ["credit"], queryFn: fetchLedger, enabled: detailed && !unconfirmed, staleTime: 0 });
  const ready = ledger.isSuccess && ledger.fetchStatus === "idle";
  const account = ready ? ledger.data.clients.find((c) => c.id === client.id) : null;

  const store = user?.store_name;
  const short = reminderText({ name: client.name, balance: client.balance, store, language });
  const detail = detailed && !unconfirmed && account
    ? accountText({ name: account.name, balance: account.balance, entries: ledger.data.entries.filter((e) => e.client_id === client.id), store, language, locale, t })
    : "";
  const failed = ledger.isError || (ready && !detail);
  const problem = !detailed ? "" : unconfirmed
    ? "This customer has changes that are not confirmed yet. Check them in Sync before sending the details."
    : failed ? "We could not prepare the details. Turn them off to send only the total." : detail ? "" : "Preparing the details...";

  const log = useMutation({
    mutationFn: logReminder,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reminders"] }),
    onError: () => setNote({ type: "error", text: "WhatsApp was opened, but the reminder was not saved in your history." }),
  });
  const logOpened = () => {
    setNote(null);
    log.mutate({ client_id: client.id, message: short }); // el detalle de las compras nunca se copia en el historial
  };

  return (
    <WhatsAppMessage data-tour="clients-reminder" client={client} message={detailed ? detail : short} onOpen={logOpened}>
      {problem && <p role="status" className="rounded-2xl px-4 py-3 text-sm" style={{ backgroundColor: "var(--white)", color: "var(--text)" }}>{t(problem)}</p>}
      {client.phone && (
        <div className="mt-3 flex items-center justify-between gap-3 text-sm font-semibold" style={{ color: "var(--warn-text)" }}>
          <span aria-hidden="true">{t("Include the account details")}</span>
          <Switch checked={detailed} onChange={setDetailed} label={t("Include the account details")} />
        </div>
      )}
      {detail && <p className="mt-1 text-xs" style={{ color: "var(--warn-text)" }}>{t("Your customer will read what you wrote in each entry. Check it before sending.")}</p>}
      {detail && !online && <p className="mt-1 text-xs font-semibold" style={{ color: "var(--warn-text)" }}>{t("You are offline: if you wrote something on another device, it is missing here.")}</p>}
      {opened && <p className="mt-3 text-xs" style={{ color: "var(--warn-text)" }}>{opened}</p>}
      <Note note={note} />
    </WhatsAppMessage>
  );
}

const MESSAGE_LOCALES = { es: "es-PA", en: "en-GB", "zh-Hans": "zh-CN", "zh-Hant-TW": "zh-TW" };

function MessageLanguagePicker({ value, onChange, t }) {
  return (
    <label className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold" style={{ color: "var(--warn-text)" }}>
      <span>{t("Message language")}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className="min-h-10 rounded-xl border px-3 text-sm" style={{ backgroundColor: "var(--white)", color: "var(--text)", borderColor: "var(--field-border)" }}>
        <option value="es">Español</option>
        <option value="en">English</option>
        <option value="zh-Hans">简体中文</option>
        <option value="zh-Hant-TW">繁體中文（台灣）</option>
      </select>
    </label>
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

// Constancia de un pago ya guardado. entry = ese pago | client.balance = lo que queda después de él
export function ReceiptModal({ client, entry, onClose }) {
  const { t, language, locale } = useLanguage();
  const [messageLanguage, setMessageLanguage] = useState(language);
  const messageLocale = MESSAGE_LOCALES[messageLanguage] || locale;
  const { user } = useAuth();
  const message = receiptText({ name: client.name, entry, balance: client.balance, store: user?.store_name, language: messageLanguage, locale: messageLocale });
  return (
    <Modal title={t("Confirm the payment by WhatsApp")} onClose={onClose}>
      <WhatsAppMessage client={client} message={message}>
        <MessageLanguagePicker value={messageLanguage} onChange={setMessageLanguage} t={t} />
      </WhatsAppMessage>
    </Modal>
  );
}
