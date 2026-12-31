import React, { useState } from "react";
import { useIsMutating, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Banknote, ShoppingCart } from "lucide-react";
import { fetchLedger, LEDGER_KEYS } from "@/api/creditApi";
import ClientModal from "@/components/clients/ClientModal";
import NewClient from "@/components/clients/NewClient";
import { ReminderModal } from "@/components/clients/Reminder";
import AutoBlock from "@/components/credit/AutoBlock";
import ClientPicker from "@/components/credit/ClientPicker";
import CustomerCard from "@/components/credit/CustomerCard";
import DebtHistory from "@/components/credit/DebtHistory";
import FiadoForm from "@/components/credit/FiadoForm";
import PaymentForm from "@/components/credit/PaymentForm";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Note from "@/components/shared/Note";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import { cardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { effectiveLimit } from "@/lib/credit";

export default function Credit() {
  const { t } = useLanguage();
  const query = useQuery({ queryKey: ["credit"], queryFn: fetchLedger });

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <PageHeading title={t("Debts & Payments")} />
          <QueryState query={query} loading="Loading your notebook..." failed="Could not load the data:" onRed>
            {query.data && <Ledger {...query.data} />}
          </QueryState>
        </div>
      </main>
      <Footer />
    </div>
  );
}

const ACTIONS = [
  { key: "fiado", label: "Add credit sale", icon: ShoppingCart },
  { key: "pago", label: "Register Payment", icon: Banknote },
];

// La cuenta abierta va en la dirección (?client=): "atrás" vuelve a la lista y recargar no la pierde.
// No se elige a nadie por adelantado: una deuda anotada a la persona equivocada no se puede borrar.
function Ledger({ clients, entries, names, settings }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const asked = params.get("new") ?? ""; // "fiado" o "pago" si se llegó con esa acción
  const clientId = params.get("client") ?? "";
  const client = clients.find((c) => c.id === clientId);
  // Mientras se guarda no se cambia de cliente: la respuesta se leería junto al nombre equivocado.
  const saving = useIsMutating({ mutationKey: ["ledger-write"] }) > 0;
  const refresh = () => {
    LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
  };
  const open = (id) => setParams({ ...(id && { client: id }), ...(asked && { new: asked }) });

  if (clients.length === 0) {
    return (
      <div data-tour="credit-empty" className="mx-auto max-w-md rounded-[28px] p-8 text-center" style={cardStyle}>
        <h2 className="mb-2 text-lg font-bold" style={{ color: "var(--text)" }}>{t("No customers yet")}</h2>
        <p className="mb-4 text-sm" style={muted}>{t("Add your first customer to start registering credits and payments.")}</p>
        <NewClient clients={clients} onPick={open} style={yellowButton} />
      </div>
    );
  }

  if (!client) {
    return (
      <>
        {names[clientId] && <Note className="mb-4" note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] } }} />}
        <ClientPicker clients={clients} asked={asked} onPick={open} />
      </>
    );
  }
  return <Account key={client.id} client={client} entries={entries} settings={settings} first={asked === "pago" ? "pago" : "fiado"} saving={saving} refresh={refresh} onChange={() => open("")} />;
}

function Account({ client, entries, settings, first, saving, refresh, onChange }) {
  const { t } = useLanguage();
  const [action, setAction] = useState(first);
  const [dialog, setDialog] = useState(""); // "" | "edit" | "remind"
  const limit = effectiveLimit(client, settings);
  // El sello «Al día» espera a que el servidor confirme: un pago sin enviar todavía podría rechazarse.
  const own = entries.filter((e) => e.client_id === client.id);
  const settled = client.balance <= 0 && own.length > 0 && !own.some((e) => e._sync);
  return (
    <div className="fiao-account">
      <CustomerCard client={client} settled={settled} limit={limit} locked={saving} onChange={onChange} onEdit={() => setDialog("edit")} onRemind={() => setDialog("remind")} />

      <section data-tour="credit-forms" className="min-w-0 rounded-[28px] p-5 sm:p-6 lg:sticky lg:top-24" style={{ ...cardStyle, gridArea: "forms" }}>
        <div data-tour="credit-tabs" className="mb-5 grid grid-cols-2 gap-1 rounded-full p-1" style={{ backgroundColor: "var(--border-cream)" }}>
          {ACTIONS.map(({ key, label, icon: Icon }) => {
            const active = action === key;
            return (
              <button key={key} type="button" data-tour={`credit-tab-${key}`} aria-pressed={active} disabled={saving} onClick={() => setAction(key)}
                className="flex min-h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-2 text-sm font-bold"
                style={{ backgroundColor: active ? (key === "fiado" ? "#B91C1C" : "#F9D103") : "transparent", color: active ? (key === "fiado" ? "#FFFFFF" : "var(--on-yellow)") : "var(--text)" }}>
                <Icon className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> {t(label)}
              </button>
            );
          })}
        </div>
        {/* Los dos siguen montados: cambiar de pestaña no borra lo escrito */}
        <div hidden={action !== "fiado"}>
          <FiadoForm client={client} entries={entries} limit={limit} settings={settings} onSettled={refresh} />
          <AutoBlock enabled={settings.auto_block} onSaved={refresh} />
        </div>
        <div hidden={action !== "pago"}>
          <PaymentForm client={client} entries={entries} onSettled={refresh} />
        </div>
      </section>

      <DebtHistory client={client} entries={entries} />

      {dialog === "edit" && <ClientModal client={client} onClose={() => setDialog("")} />}
      {dialog === "remind" && <ReminderModal client={client} onClose={() => setDialog("")} />}
    </div>
  );
}
