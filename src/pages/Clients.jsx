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
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { muted, yellowButton } from "@/components/shared/styles";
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
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-8">
            <div className="text-white">
              <h1 className="font-bold text-3xl sm:text-4xl mb-2" style={{ fontFamily: "Poppins" }}>{t("Client Management")}</h1>
              <p className="font-semibold text-lg mb-2">{t("Each client, with a clear account")}</p>
              <p className="text-sm max-w-lg">{t("Register your customers in seconds and see at a glance who is up to date, who owes, and who to remind.")}</p>
            </div>
            <button type="button" data-tour="clients-new" onClick={() => setModal({ client: null })} className="self-start min-h-11 flex items-center gap-2 px-5 rounded-full text-sm font-bold" style={yellowButton}>
              <Plus className="w-4 h-4" aria-hidden="true" /> {t("New client")}
            </button>
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <div data-tour="clients-main" className="min-w-0 lg:col-span-2 rounded-3xl p-5 sm:p-6" style={{ backgroundColor: "var(--white)", boxShadow: "0 10px 30px rgba(0,0,0,0.08)" }}>
              <SearchField data-tour="clients-search" className="mb-4" value={search} onChange={setSearch} label={t("Search client by name or phone...")} />
              <div data-tour="clients-filters" className="flex flex-wrap gap-2 mb-5">
                {FILTERS.map((f) => (
                  <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{t(f)}</Chip>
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
              {target && <ReminderCard key={target.id} client={target} />}
            </div>

            {query.data && <CollectionsCard debtors={debtors} selectedId={target?.id} onSelect={setReminderId} />}
          </div>
        </div>
      </main>
      <Footer />

      {modal && <ClientModal client={modal.client} onClose={() => setModal(null)} />}
    </div>
  );
}
