import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { fetchClients } from "@/api/clientsApi";
import ClientList from "@/components/clients/ClientList";
import ClientModal from "@/components/clients/ClientModal";
import { CollectionsCard, ReminderCard } from "@/components/clients/Collections";
import Chip from "@/components/shared/Chip";
import PageHeader from "@/components/shared/PageHeader";
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { muted } from "@/components/shared/styles";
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
  const count = (f) => (f === "All" ? clients.length : clients.filter((c) => c.status === f).length);

  return (
    <>
      <PageHeader
        title={t("Clients")}
        action={
          <button type="button" data-tour="clients-new" onClick={() => setModal({ client: null })} className="btn btn-primary">
            <Plus className="h-4 w-4" aria-hidden="true" /> {t("New client")}
          </button>
        }
      >
        {t("Each client, with a clear account")}
      </PageHeader>

      <div className={`grid gap-x-10 gap-y-10 ${query.data ? "xl:grid-cols-[minmax(0,1fr)_19rem]" : ""}`}>
        <div data-tour="clients-main" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <SearchField data-tour="clients-search" className="w-full sm:w-auto sm:min-w-[15rem] sm:flex-1" value={search} onChange={setSearch} label={t("Search client by name or phone...")} />
            <div data-tour="clients-filters" className="flex min-w-0 max-w-full flex-wrap gap-1.5 [&>button]:px-3">
              {FILTERS.map((f) => (
                <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>
                  {/* Sin datos no se muestra cuenta: un cero parecería real. */}
                  {t(f)}{query.data && <> <span className="fig font-normal">{count(f)}</span></>}
                </Chip>
              ))}
            </div>
          </div>

          <QueryState query={query} loading="Loading clients..." failed="Could not load clients:">
            {clients.length === 0 ? (
              <div className="border-y py-7" style={{ borderColor: "var(--rule)" }}>
                <p className="font-semibold">{t("No clients yet")}</p>
                <p className="mb-4 mt-1 text-sm" style={muted}>{t("Add your first customer to start your digital notebook.")}</p>
                <button type="button" onClick={() => setModal({ client: null })} className="btn btn-plain">{t("Add first client")}</button>
              </div>
            ) : filtered.length === 0 ? (
              <p role="status" className="border-y py-7 text-sm" style={{ ...muted, borderColor: "var(--rule)" }}>{t("No clients match your search or filter.")}</p>
            ) : (
              <ClientList clients={filtered} onOpen={(client) => setModal({ client })} />
            )}
          </QueryState>
        </div>

        {query.data && (
          <div className="min-w-0 space-y-8">
            <CollectionsCard debtors={debtors} selectedId={target?.id} onSelect={setReminderId} />
            {target && <ReminderCard key={target.id} client={target} />}
          </div>
        )}
      </div>

      {modal && <ClientModal client={modal.client} onClose={() => setModal(null)} />}
    </>
  );
}
