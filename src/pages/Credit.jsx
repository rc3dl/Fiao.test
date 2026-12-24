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
import Avatar from "@/components/shared/Avatar";
import Note from "@/components/shared/Note";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { cardStyle, innerCardStyle, fieldClass, fieldStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { effectiveLimit, money, rankDebtors } from "@/lib/credit";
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
  const paying = params.get("new") === "pago"; // desde el panel: "Registrar pago" pone ese formulario primero
  const { client, clientId, select, missing } = useSelectedClient(clients, params.get("client") ?? "", params.has("new"));
  const saving = useIsMutating({ mutationKey: ["ledger-write"] }) > 0;
  const refresh = () => {
    LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
  };

  if (clients.length === 0 && !clientId) {
    return (
      <div data-tour="credit-empty" className="max-w-md mx-auto rounded-2xl p-8 text-center" style={cardStyle}>
        <h2 className="font-bold text-lg mb-2" style={{ color: "var(--text)" }}>{t("No customers yet")}</h2>
        <p className="text-sm mb-4" style={muted}>{t("Add your first customer to start registering credits and payments.")}</p>
        <Link to="/clients" className="inline-flex min-h-11 items-center px-5 rounded-full text-sm font-bold" style={yellowButton}>{t("Go to Clients")}</Link>
      </div>
    );
  }

  const limit = client ? effectiveLimit(client, settings) : 0;
  const payment = client && <PaymentForm key={`pago-${clientId}`} client={client} onSettled={refresh} />;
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
              {!client && <option value="" disabled>{t("Choose a customer")}</option>}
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
        {!clientId && <PickClient clients={clients} paying={paying} onPick={select} />}
        {client && (
          <>
            {paying && payment}
            <FiadoForm key={`fiado-${clientId}`} client={client} limit={limit} settings={settings} onSettled={refresh} />
            {!paying && payment}
            <DebtHistory key={`history-${clientId}`} client={client} entries={entries} />
          </>
        )}
      </div>

      <LedgerSide clients={clients} entries={entries} names={names} />
    </div>
  );
}

// Se llegó con "Anotar fiado" o "Registrar pago": primero se dice quién es. Los que deben van delante.
function PickClient({ clients, paying, onPick }) {
  const { t } = useLanguage();
  const debtors = rankDebtors(clients);
  const options = (paying ? debtors : [...debtors, ...clients.filter((c) => !(c.balance > 0))]).slice(0, 8);
  return (
    <section className="rounded-2xl p-5" style={cardStyle}>
      <h2 className="mb-3 text-lg font-bold" style={{ color: "var(--text)" }}>{paying ? t("Who is paying?") : t("Who is taking it?")}</h2>
      {options.length === 0 && <p className="text-sm" style={muted}>{t("Nobody owes you right now. 🎉")}</p>}
      <ul className="grid gap-2 sm:grid-cols-2">
        {options.map((c) => (
          <li key={c.id} className="min-w-0">
            <button type="button" onClick={() => onPick(c.id)} className="fiao-link flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left" style={innerCardStyle}>
              <Avatar name={c.name} />
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold" style={{ color: "var(--text)" }}>{c.name}</span>
                <span className="fiao-num block text-xs" style={muted}>{money(c.balance)}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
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
