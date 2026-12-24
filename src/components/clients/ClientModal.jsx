import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addClient, archiveClient, CLIENT_KEYS, editClient } from "@/api/clientsApi";
import Modal from "@/components/shared/Modal";
import Note from "@/components/shared/Note";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, parseLimit, validatePhone } from "@/lib/credit";
import { createRequestKey } from "@/lib/requestKey";
import { confirmAction } from "@/native/confirm";

// Ventana para crear un cliente nuevo (client = null) o ver y editar uno existente.
export default function ClientModal({ client, onClose }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isNew = !client;
  const [requestKey] = useState(() => createRequestKey());
  const [name, setName] = useState(client?.name || "");
  const [phone, setPhone] = useState(client?.phone || "");
  const [limit, setLimit] = useState(client?.credit_limit ?? "");
  const [error, setError] = useState("");

  const options = {
    onSuccess: onClose,
    onError: (e) => setError(e.message),
    onSettled: () => {
      CLIENT_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
  };
  const save = useMutation({
    mutationFn: (/** @type {{ name: string; phone: string; credit_limit: string | number }} */ values) =>
      isNew ? addClient({ ...values, request_id: requestKey.for(values) }) : editClient(client, values),
    ...options,
  });
  const archive = useMutation({ mutationFn: () => archiveClient(client.id), ...options });
  const busy = save.isPending || archive.isPending;

  const submit = (e) => {
    e.preventDefault();
    const problem =
      (!name.trim() && "Name is required.") ||
      validatePhone(phone) ||
      (Number.isNaN(parseLimit(limit)) && "Credit limit must be a number of 0 or more.") ||
      "";
    setError(problem);
    if (!problem) save.mutate({ name, phone, credit_limit: limit });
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
    <Modal title={isNew ? t("New client") : client.name} onClose={onClose} busy={busy}>
      {!isNew && (
        <dl className="ruled mb-5 border-y" style={{ borderColor: "var(--rule)" }}>
          {[
            { label: "Debt", value: client.balance > 0 ? money(client.balance) : "—" },
            { label: "Overdue", value: client.overdue > 0 ? money(client.overdue) : "—" },
            { label: "Purchases", value: client.purchases },
          ].map((s) => (
            <div key={s.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="text-sm" style={muted}>{t(s.label)}</dt>
              <dd className="fig font-semibold">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="field-label">{t("Name *")}</span>
          <input value={name} onChange={(e) => setName(e.target.value)} autoFocus={isNew} placeholder="Ramón Batista" autoCapitalize="words" autoComplete="off" className="field" />
        </label>
        <label className="block">
          <span className="field-label">{t("Phone (for WhatsApp reminders)")}</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="6123-4567" inputMode="tel" autoComplete="off" className="field" />
        </label>
        <div>
          <label className="block">
            <span className="field-label">{t("Credit limit (B/.)")}</span>
            <input value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="100" inputMode="decimal" autoComplete="off" aria-describedby="client-limit-hint" className="field" />
          </label>
          <p id="client-limit-hint" className="field-hint">{t("If you leave it empty, your default limit is used.")}</p>
        </div>

        <Note note={error ? { type: "error", text: error } : null} className="" />

        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={busy} className="btn btn-primary flex-1">
            {save.isPending ? t("Saving...") : isNew ? t("Add client") : t("Save changes")}
          </button>
          <button type="button" onClick={onClose} disabled={busy} className="btn btn-plain">
            {t("Cancel")}
          </button>
        </div>

        {!isNew && (
          <button type="button" onClick={handleArchive} disabled={busy} className="btn btn-text w-full" style={{ color: "var(--bad-text)" }}>
            {archive.isPending ? t("Archiving...") : t("Archive this client")}
          </button>
        )}
      </form>
    </Modal>
  );
}
