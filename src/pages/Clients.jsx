import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { fetchClients } from "@/api/clientsApi";
import ClientList from "@/components/clients/ClientList";
import ClientModal from "@/components/clients/ClientModal";
import { CollectionsCard, ReminderCard } from "@/components/clients/Collections";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import Chip from "@/components/shared/Chip";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { cardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { rankDebtors } from "@/lib/credit";

const FILTERS = ["All", "On Time", "Pending", "Overdue"];

export default function Clients() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | { client } (client = null para "nuevo")
  const [reminderId, setReminderId] = useState(null);

  const query = useQuery({ queryKey: ["clients"], queryFn: fetchClients });
  const clients = useMemo(() => query.data ?? [], [query.data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digits = q.replace(/\D/g, "");
    return clients.filter((c) => {
      const matchFilter = filter === "All" || c.status === filter;
      const matchSearch = !q || c.name.toLowerCase().includes(q) || (digits && (c.phone || "").replace(/\D/g, "").includes(digits));
      return matchFilter && matchSearch;
    });
  }, [clients, filter, search]);

  const debtors = useMemo(() => rankDebtors(clients), [clients]);
  const target = debtors.find((c) => c.id === reminderId) || debtors[0];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          <PageHeading title={t("Client Management")} lead={t("Register your customers in seconds and see at a glance who is up to date, who owes, and who to remind.")}>
            <button type="button" data-tour="clients-new" onClick={() => setModal({ client: null })} className="self-start sm:self-auto min-h-11 flex flex-shrink-0 items-center gap-2 px-5 rounded-full text-sm font-bold" style={yellowButton}>
              <Plus className="w-4 h-4" aria-hidden="true" /> {t("New client")}
            </button>
          </PageHeading>

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:gap-5">
            <div data-tour="clients-main" className="min-w-0 rounded-2xl p-4 sm:p-6" style={cardStyle}>
              <SearchField data-tour="clients-search" className="mb-4" value={search} onChange={setSearch} label={t("Search client by name or phone...")} />
              <div data-tour="clients-filters" className="flex flex-wrap gap-2 mb-5">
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
                  <ClientList clients={filtered} onOpen={(client) => setModal({ client })} />
                )}
              </QueryState>
            </div>

            {query.data && (
              <div className="min-w-0 space-y-4 lg:space-y-5">
                <CollectionsCard debtors={debtors} selectedId={target?.id} onSelect={setReminderId} />
                {target && <ReminderCard key={target.id} client={target} />}
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />

      {modal && <ClientModal client={modal.client} onClose={() => setModal(null)} />}
    </div>
  );
}
