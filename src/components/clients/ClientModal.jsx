import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addClient, archiveClient, CLIENT_KEYS, editClient } from "@/api/clientsApi";
import { fetchLedger } from "@/api/creditApi";
import Modal from "@/components/shared/Modal";
import Note from "@/components/shared/Note";
import { fieldStyle, labelClass, muted, plainButton, redButton, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { findTwin, money, parseLimit, validatePhone } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { confirmAction } from "@/native/confirm";

const input = "w-full rounded-xl px-4 py-2.5 text-base sm:text-sm border";

// Ventana para crear un cliente nuevo (client = null) o editar los datos de uno existente. Su deuda se ve en su cuenta.
//   clients = los que ya hay, para avisar si se repite | draft = lo que ya se había escrito al buscarlo
//   onPick(id) = seguir con el cliente que ya existía y, si openNew, también con el recién creado
/** @param {{ client: any, clients?: any[], draft?: { name?: string, phone?: string }, onPick?: (id: string) => void, openNew?: boolean, onClose: () => void }} props */
export default function ClientModal({ client, clients = [], draft = {}, onPick, openNew = false, onClose }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isNew = !client;
  const [requestKey] = useState(() => createRequestKey());
  const [name, setName] = useState(client?.name || draft.name || "");
  const [phone, setPhone] = useState(client?.phone || draft.phone || "");
  const [limit, setLimit] = useState(client?.credit_limit ?? "");
  const [error, setError] = useState("");
  const [twins, setTwins] = useState([]); // parecidos que ya existen: se pregunta por cada uno antes de crear otro
  const twin = twins.at(-1);
  const [savedId, setSavedId] = useState(""); // ya se creó, pero no se pudo releer la lista: reintentar solo relee

  const warnedAt = useRef(0);
  const sending = useRef(false); // dos toques seguidos llegan antes de que el botón se desactive

  const options = {
    onError: (e) => setError(e.message),
    onSettled: () => {
      sending.current = false;
      CLIENT_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
  };
  const pick = (id) => {
    onPick?.(id);
    onClose();
  };
  const save = useMutation({
    mutationFn: async (/** @type {{ name: string; phone: string; credit_limit: string | number }} */ values) => {
      if (!isNew) await editClient(client, values);
      else if (!savedId) await addClient({ ...values, request_id: requestKey.for(values) });
    },
    ...options,
    onSuccess: async (_result, values) => {
      if (!isNew || !openNew) return onClose();
      const id = savedId || requestKey.for(values);
      await queryClient.cancelQueries({ queryKey: ["credit"] }); // una lectura que empezó antes no traería al cliente nuevo
      const ledger = await queryClient.fetchQuery({ queryKey: ["credit"], queryFn: fetchLedger, staleTime: 0 }).catch(() => null);
      if (ledger?.clients.some((c) => c.id === id)) return pick(id); // su cuenta se abre cuando ya está en la lista
      setSavedId(id);
      return setError("The customer was saved, but we could not open their account.");
    },
  });
  const archive = useMutation({ mutationFn: () => archiveClient(client.id), ...options, onSuccess: onClose });
  const busy = save.isPending || archive.isPending;

  const submit = (e) => {
    e.preventDefault();
    if (!twin || savedId) send(); // con el aviso a la vista se responde con sus botones: ni Enter ni otro toque lo saltan
  };
  const send = () => {
    const problem =
      (!name.trim() && "Name is required.") ||
      validatePhone(phone) ||
      (Number.isNaN(parseLimit(limit)) && "Credit limit must be a number of 0 or more.") ||
      "";
    setError(problem);
    if (problem) return;
    const values = { name, phone, credit_limit: limit };
    if (isNew && !savedId) {
      const id = requestKey.for(values);
      // Se guardó antes pero la respuesta se perdió: es este mismo cliente, no uno repetido.
      if (clients.some((c) => c.id === id)) return openNew ? pick(id) : onClose();
      const found = findTwin(clients.filter((c) => !twins.some((seen) => seen.id === c.id)), values);
      if (found) {
        warnedAt.current = Date.now();
        return setTwins([...twins, found]);
      }
    }
    if (sending.current) return;
    sending.current = true;
    save.mutate(values);
  };

  const handleArchive = async () => {
    setError("");
    if (client.balance > 0) {
      return setError(t("{name} still owes {amount}. Register the payment first, then archive.", { name: client.name, amount: money(client.balance) }));
    }
    const ok = await confirmAction(t("Archive {name}? They will disappear from the list, but their history is kept.", { name: client.name }));
    if (ok) archive.mutate();
  };

  return (
    <Modal title={isNew ? t("New client") : t("Edit customer")} onClose={onClose} busy={busy}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className={labelClass} style={muted}>{t("Name *")}</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setTwins([]); }} autoFocus={isNew} placeholder="Ramón Batista" autoCapitalize="words" autoComplete="off" readOnly={Boolean(savedId)} className={input} style={fieldStyle} />
        </label>
        <label className="block">
          <span className={labelClass} style={muted}>{t("Phone (for WhatsApp reminders)")}</span>
          <input value={phone} onChange={(e) => { setPhone(e.target.value); setTwins([]); }} placeholder="6123-4567" inputMode="tel" autoComplete="off" readOnly={Boolean(savedId)} className={input} style={fieldStyle} />
        </label>
        <label className="block">
          <span className={labelClass} style={muted}>{t("Credit limit (B/.) — empty = use your default")}</span>
          <input value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="100" inputMode="decimal" autoComplete="off" readOnly={Boolean(savedId)} className={input} style={fieldStyle} />
        </label>

        <Note note={error ? { type: "error", text: error } : null} className="" />

        {twin && !savedId && (
          <div role="alert" className="rounded-2xl p-4 text-sm" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
            <p className="break-words font-semibold">
              {twin.balance > 0 ? t("You already have {name}, who owes {amount}. Is this someone else?", { name: twin.name, amount: money(twin.balance) }) : t("You already have {name}, with no debt. Is this someone else?", { name: twin.name })}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {onPick && <button type="button" onClick={() => pick(twin.id)} disabled={busy} className="min-h-11 rounded-full px-5 font-bold disabled:opacity-60" style={yellowButton}>{t("It's the same person")}</button>}
              {/* Un toque repetido no cuenta como respuesta al aviso que acaba de salir */}
              <button type="button" onClick={() => Date.now() - warnedAt.current > 600 && send()} disabled={busy} className="min-h-11 rounded-full border px-5 font-bold disabled:opacity-60" style={plainButton}>{t("Someone else: create")}</button>
            </div>
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={busy || (Boolean(twin) && !savedId)} className="flex-1 py-3 rounded-full font-bold text-sm disabled:opacity-60" style={redButton}>
            {save.isPending ? t("Saving...") : savedId ? t("Try again") : isNew ? t("Add client") : t("Save changes")}
          </button>
          <button type="button" onClick={onClose} disabled={busy} className="px-5 py-3 rounded-full font-bold text-sm border disabled:opacity-60" style={plainButton}>
            {t("Cancel")}
          </button>
        </div>

        {!isNew && (
          <button type="button" onClick={handleArchive} disabled={busy} className="w-full min-h-11 text-sm font-semibold disabled:opacity-60" style={{ color: "var(--bad-text)" }}>
            {archive.isPending ? t("Archiving...") : t("Archive this client")}
          </button>
        )}
      </form>
    </Modal>
  );
}
