import { useState } from "react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { fetchLedger, saveAutoBlock, LEDGER_KEYS } from "@/api/creditApi";
import CustomerCard from "@/components/credit/CustomerCard";
import DebtHistory from "@/components/credit/DebtHistory";
import FiadoForm from "@/components/credit/FiadoForm";
import PaymentForm from "@/components/credit/PaymentForm";
import Chip from "@/components/shared/Chip";
import Note from "@/components/shared/Note";
import PageHeader from "@/components/shared/PageHeader";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { effectiveLimit } from "@/lib/credit";
import { useSelectedClient } from "@/lib/useSelectedClient";

export default function Credit() {
  const { t } = useLanguage();
  const query = useQuery({ queryKey: ["credit"], queryFn: fetchLedger });
  return (
    <>
      <PageHeader title={t("Debts & Payments")}>{t("Choose a customer and write down what they take or what they pay.")}</PageHeader>
      <QueryState query={query} loading="Loading your notebook..." failed="Could not load the data:">
        {query.data && <Ledger {...query.data} />}
      </QueryState>
    </>
  );
}

// Dirección: ?client=<id> abre la cuenta de ese cliente y ?action=payment empieza por el pago.
function Ledger({ clients, entries, names, settings }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const { client, clientId, select, missing } = useSelectedClient(clients, params.get("client") ?? "");
  const [form, setForm] = useState(params.get("action") === "payment" ? "payment" : "credit");
  const saving = useIsMutating({ mutationKey: ["ledger-write"] }) > 0;
  const refresh = () => {
    LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
  };

  if (!clientId) {
    return (
      <div data-tour="credit-empty" className="max-w-lg border-y py-7" style={{ borderColor: "var(--rule)" }}>
        <h2 className="mb-2 font-heading text-lg font-semibold">{t("No customers yet")}</h2>
        <p className="mb-5 text-sm leading-relaxed" style={muted}>{t("Add your first customer to start registering credits and payments.")}</p>
        <Link to="/clients" className="btn btn-primary">{t("Go to Clients")}</Link>
      </div>
    );
  }

  const limit = client ? effectiveLimit(client, settings) : 0;
  return (
    <div className="space-y-8">
      <div className="grid gap-x-10 gap-y-5 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
        <div data-tour="credit-customer" className="min-w-0">
          <label htmlFor="customer" className="field-label">{t("Customer")}</label>
          <div className="relative">
            {/* Mientras se guarda no se cambia de cliente: la respuesta se leería junto al nombre equivocado. */}
            <select id="customer" value={client ? clientId : ""} onChange={(e) => select(e.target.value)} disabled={saving}
              className="field appearance-none pr-10 font-semibold">
              {missing && <option value="" disabled>{t("Choose a customer")}</option>}
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2" style={muted} aria-hidden="true" />
          </div>
          {missing && (
            <Note note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] || t("That customer") } }} />
          )}
        </div>
        {client && <CustomerCard client={client} limit={limit} />}
      </div>

      {client && (
        <>
          <div>
            {/* En pantallas pequeñas se ve un formulario a la vez; en grandes, los dos como una libreta abierta. */}
            <div role="group" aria-label={t("What do you want to write down?")} className="mb-3 grid grid-cols-2 gap-2 lg:hidden">
              <Chip data-tour="credit-mode-new" active={form === "credit"} onClick={() => setForm("credit")}>{t("Credit (fiado)")}</Chip>
              <Chip data-tour="credit-mode-payment" active={form === "payment"} onClick={() => setForm("payment")}>{t("Payment")}</Chip>
            </div>
            <div className="sheet grid lg:grid-cols-2 lg:divide-x lg:divide-[color:var(--rule)]">
              <div className={`min-w-0 ${form === "credit" ? "" : "hidden lg:block"}`}>
                <FiadoForm key={`fiado-${clientId}`} client={client} limit={limit} settings={settings} onSettled={refresh} />
              </div>
              <div className={`min-w-0 ${form === "payment" ? "" : "hidden lg:block"}`}>
                <PaymentForm key={`pago-${clientId}`} client={client} onSettled={refresh} />
              </div>
            </div>
          </div>
          <DebtHistory key={`history-${clientId}`} client={client} entries={entries} />
        </>
      )}
      <AutoBlock enabled={settings.auto_block} onSaved={refresh} />
    </div>
  );
}

// Interruptor "Automatic Blocking": es un ajuste del negocio, no de un cliente.
function AutoBlock({ enabled, onSaved }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [note, setNote] = useState(null);
  const save = useMutation({
    mutationFn: saveAutoBlock,
    onMutate: () => setNote(null),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["settings"] }),
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled: onSaved,
  });

  return (
    <section data-tour="credit-block" className="border-t pt-5" style={{ borderColor: "var(--rule)" }}>
      <div className="flex max-w-2xl items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold">{t("Automatic Blocking")}</h2>
          <p className="mt-1 text-sm leading-relaxed" style={muted}>{t("Stop new credit when it would take a customer over their limit.")}</p>
        </div>
        <Switch checked={enabled} onChange={(value) => save.mutate(value)} label={t("Automatic blocking")} disabled={save.isPending} />
      </div>
      <Note note={note} />
    </section>
  );
}
