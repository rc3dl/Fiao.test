import React, { useState } from "react";
import { useIsMutating, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { fetchLedger, saveAutoBlock, LEDGER_KEYS } from "@/api/creditApi";
import CustomerCard from "@/components/credit/CustomerCard";
import DebtHistory from "@/components/credit/DebtHistory";
import FiadoForm from "@/components/credit/FiadoForm";
import LedgerSide from "@/components/credit/LedgerSide";
import PaymentForm from "@/components/credit/PaymentForm";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Note from "@/components/shared/Note";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { cardStyle, fieldClass, fieldStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { effectiveLimit } from "@/lib/credit";
import { useSelectedClient } from "@/lib/useSelectedClient";

export default function Credit() {
  const { t } = useLanguage();
  const query = useQuery({ queryKey: ["credit"], queryFn: fetchLedger });

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          <PageHeading title={t("Debts & Payments")} lead={t("Track all purchases and payments for every customer.")} />
          <QueryState query={query} loading="Loading your notebook..." failed="Could not load the data:" onRed>
            {query.data && <Ledger {...query.data} />}
          </QueryState>
        </div>
      </main>
      <Footer />
    </div>
  );
}

function Ledger({ clients, entries, names, settings }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const { client, clientId, select, missing } = useSelectedClient(clients, params.get("client") ?? "");
  const saving = useIsMutating({ mutationKey: ["ledger-write"] }) > 0;
  const refresh = () => {
    LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
  };

  if (!clientId) {
    return (
      <div data-tour="credit-empty" className="max-w-md mx-auto rounded-2xl p-8 text-center" style={cardStyle}>
        <h2 className="font-bold text-lg mb-2" style={{ color: "var(--text)" }}>{t("No customers yet")}</h2>
        <p className="text-sm mb-4" style={muted}>{t("Add your first customer to start registering credits and payments.")}</p>
        <Link to="/clients" className="inline-flex min-h-11 items-center px-5 rounded-full text-sm font-bold" style={yellowButton}>{t("Go to Clients")}</Link>
      </div>
    );
  }

  const limit = client ? effectiveLimit(client, settings) : 0;
  return (
    // En el teléfono las columnas se deshacen: primero el cliente y los formularios, y el ajuste del bloqueo al final.
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1.1fr)] lg:items-start lg:gap-5">
      <div className="contents min-w-0 lg:block lg:space-y-5">
        <div data-tour="credit-customer" className="rounded-2xl p-5" style={cardStyle}>
          <label htmlFor="customer" className="text-sm font-semibold block mb-2" style={{ color: "var(--text)" }}>{t("Select a customer")}</label>
          <div className="relative">
            {/* Mientras se guarda no se cambia de cliente: la respuesta se leería junto al nombre equivocado. */}
            <select id="customer" value={client ? clientId : ""} onChange={(e) => select(e.target.value)} disabled={saving}
              className={`${fieldClass} appearance-none pr-10 font-semibold disabled:opacity-60`} style={fieldStyle}>
              {missing && <option value="" disabled>{t("Choose a customer")}</option>}
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={muted} aria-hidden="true" />
          </div>
          {missing && (
            <Note note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] || t("That customer") } }} />
          )}
        </div>
        {client && <CustomerCard client={client} limit={limit} />}
        <AutoBlockCard enabled={settings.auto_block} onSaved={refresh} />
      </div>

      <div className="min-w-0 space-y-5">
        {client && (
          <>
            <FiadoForm key={`fiado-${clientId}`} client={client} limit={limit} settings={settings} onSettled={refresh} />
            <PaymentForm key={`pago-${clientId}`} client={client} onSettled={refresh} />
            <DebtHistory key={`history-${clientId}`} client={client} entries={entries} />
          </>
        )}
      </div>

      <LedgerSide clients={clients} entries={entries} names={names} />
    </div>
  );
}

// Interruptor "Automatic Blocking": es un ajuste del negocio, no de un cliente.
function AutoBlockCard({ enabled, onSaved }) {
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
    <div data-tour="credit-block" className="order-last rounded-2xl p-5" style={cardStyle}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-semibold text-sm mb-1" style={{ color: "var(--text)" }}>{t("Automatic Blocking")}</h2>
          <p className="text-xs leading-relaxed" style={muted}>{t("If a customer exceeds the debt limit, system prevents new credits.")}</p>
        </div>
        <Switch checked={enabled} onChange={(value) => save.mutate(value)} label={t("Automatic blocking")} disabled={save.isPending} />
      </div>
      <Note note={note} />
    </div>
  );
}
