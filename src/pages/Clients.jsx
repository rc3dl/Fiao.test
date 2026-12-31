import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { fetchClients } from "@/api/clientsApi";
import ClientList from "@/components/clients/ClientList";
import ClientModal from "@/components/clients/ClientModal";
import Collections from "@/components/clients/Collections";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Chip from "@/components/shared/Chip";
import FirstTip from "@/tour/FirstTip";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { cardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { matchesClient, money, rankDebtors, summarize } from "@/lib/credit";

const FILTERS = ["All", "On Time", "Pending", "Overdue"];

export default function Clients() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | { client } (client = null para "nuevo")
  const [reminderId, setReminderId] = useState(null);

  const query = useQuery({ queryKey: ["clients"], queryFn: fetchClients });
  const clients = useMemo(() => query.data ?? [], [query.data]);

  const filtered = useMemo(
    () => clients.filter((c) => (filter === "All" || c.status === filter) && matchesClient(c, search)),
    [clients, filter, search]
  );

  const debtors = useMemo(() => rankDebtors(clients), [clients]);
  const target = debtors.find((c) => c.id === reminderId) || debtors[0];
  const owed = useMemo(() => summarize(clients, []).outstanding, [clients]);
  const lead = !query.data || clients.length === 0 ? "" : debtors.length === 0 ? t("Nobody owes you right now.")
    : t(debtors.length === 1 ? "1 customer owes you {amount}" : "{count} customers owe you {amount}", { count: debtors.length, amount: money(owed) });

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <PageHeading title={t("Clients")} lead={lead}>
            <button type="button" data-tour="clients-new" onClick={() => setModal({ client: null })} className="self-start sm:self-auto min-h-12 flex flex-shrink-0 items-center gap-2 px-6 rounded-full text-sm font-bold" style={yellowButton}>
              <Plus className="w-4 h-4" strokeWidth={3} aria-hidden="true" /> {t("New client")}
            </button>
          </PageHeading>
          <FirstTip id="clients" className="mb-4" />

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-5">
            <div data-tour="clients-main" className="min-w-0 rounded-[28px] p-4 sm:p-6" style={cardStyle}>
              <SearchField data-tour="clients-search" className="mb-4" value={search} onChange={setSearch} label={t("Search client by name or phone...")} />
              <div data-tour="clients-filters" className="grid grid-cols-2 gap-2 mb-5 sm:flex sm:flex-wrap">
                {FILTERS.map((f) => (
                  <Chip key={f} active={filter === f} onClick={() => setFilter(f)}
                    count={query.data ? clients.filter((c) => f === "All" || c.status === f).length : undefined}>{t(f)}</Chip>
                ))}
              </div>

              <QueryState query={query} loading="Loading clients..." failed="Could not load clients:">
                {clients.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="font-bold mb-1" style={{ color: "var(--text)" }}>{t("No clients yet")}</p>
                    <p className="text-sm mb-4" style={muted}>{t("Add your first customer to start your digital notebook.")}</p>
                    <button type="button" onClick={() => setModal({ client: null })} className="min-h-11 px-5 rounded-full text-sm font-bold" style={yellowButton}>{t("Add first client")}</button>
                  </div>
                ) : filtered.length === 0 ? (
                  <p role="status" className="py-10 text-center text-sm" style={muted}>{t("No clients match your search or filter.")}</p>
                ) : (
                  <ClientList clients={filtered} onEdit={(client) => setModal({ client })} />
                )}
              </QueryState>
            </div>

            {query.data && clients.length > 0 && <Collections debtors={debtors} selected={target} onSelect={setReminderId} />}
          </div>
        </div>
      </main>
      <Footer />

      {modal && <ClientModal client={modal.client} clients={clients} onPick={(id) => navigate(`/credit?client=${id}`)} onClose={() => setModal(null)} />}
    </div>
  );
}
