import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, PackageOpen } from "lucide-react";
import { fetchDashboard } from "@/api/dashboardApi";
import PageHeader from "@/components/shared/PageHeader";
import QueryNotice from "@/components/shared/QueryNotice";
import { RowsSkeleton } from "@/components/shared/Skeleton";
import { muted } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { firstName, money, overdueShare, pendingFor, rankDebtors, relativeDay, summarize, todayPanama } from "@/lib/credit";

// Mientras no hay datos se muestra "—", nunca un cero que parecería real.
const EMPTY = { clients: [], entries: [], names: {}, lowStock: [] };

// Portada de la libreta. La web y Android usan la misma: cambia el menú de alrededor, no los datos.
export default function Dashboard() {
  const { t, locale } = useLanguage();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });
  const { clients, entries, names, lowStock } = query.data ?? EMPTY;
  const ready = Boolean(query.data);
  const today = todayPanama();
  const overview = useMemo(() => summarize(clients, entries, today), [clients, entries, today]);
  const debtors = useMemo(() => rankDebtors(clients), [clients]);
  const overdue = useMemo(() => overdueShare(clients), [clients]);
  const dash = (value) => (ready ? value : "—");
  const date = new Date(`${today}T12:00:00Z`).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  const facts = [
    { label: "Payments Today", value: money(overview.paymentsToday) },
    { label: "Customers with Debt", value: overview.customersWithDebt },
    { label: "Customers with overdue debt", value: overview.overdueCustomers },
  ];

  return (
    <>
      <PageHeader
        title={user?.store_name || firstName(user?.full_name) || t("Your notebook")}
        action={
          <div className="flex w-full gap-2 sm:w-auto">
            <Link to="/credit" className="btn btn-primary flex-1 sm:flex-none">{t("Write down a credit")}</Link>
            <Link to="/credit?action=payment" className="btn btn-yellow flex-1 sm:flex-none">{t("Register Payment")}</Link>
          </div>
        }
      >
        <span className="inline-block first-letter:uppercase">{date}</span>
      </PageHeader>

      <QueryNotice query={query} failed="Could not load your numbers:" />

      <section data-tour="dash-stats" aria-label={t("Your numbers today")} className="grid gap-x-12 gap-y-6 border-y py-7 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] md:items-center" style={{ borderColor: "var(--rule)" }}>
        <div className="min-w-0">
          <p className="text-base font-semibold" style={{ color: "var(--text)" }}>{t("Owed to you")}</p>
          <p className="fig mt-1 text-[clamp(2.5rem,9vw,4rem)] font-bold leading-none tracking-tight" style={{ color: "var(--text)" }}>
            <span className="marker">{dash(money(overview.outstanding))}</span>
          </p>
          {ready && overdue.amount > 0 && (
            <div className="mt-5 max-w-md">
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border-cream)" }}>
                <div className="h-full" style={{ width: `${overdue.percent}%`, backgroundColor: "var(--accent-text)" }} />
              </div>
              <p className="mt-2 text-sm" style={muted}>
                <strong className="fig font-semibold" style={{ color: "var(--bad-text)" }}>{money(overdue.amount)}</strong> {t("is past its due date.")}
              </p>
            </div>
          )}
        </div>
        <dl className="ruled">
          {facts.map((fact) => (
            <div key={fact.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-sm" style={muted}>{t(fact.label)}</dt>
              <dd className="fig text-lg font-semibold" style={{ color: "var(--text)" }}>{dash(fact.value)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {lowStock.length > 0 && (
        <Link to="/products" className="mt-5 flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
          <PackageOpen className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1 break-words">
            {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low:")}{" "}
            {lowStock.slice(0, 3).map((p) => p.name).join(", ")}
            {lowStock.length > 3 ? ` ${t("and {count} more", { count: lowStock.length - 3 })}` : ""}
          </span>
          <ArrowRight className="h-4 w-4 flex-shrink-0" aria-hidden="true" />
        </Link>
      )}

      <div className="mt-9 grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section data-tour="dash-collect" className="min-w-0">
          <SectionTitle to="/clients" link={t("All clients")}>{t("Who to collect")}</SectionTitle>
          {query.isPending ? <RowsSkeleton /> : !ready ? null : clients.length === 0 ? (
            <div className="py-5">
              <p className="mb-4 text-sm leading-relaxed" style={muted}>{t("Add your first customer. Then you can write down what they take on credit and what they pay back.")}</p>
              <Link to="/clients" className="btn btn-plain">{t("Add a customer")}</Link>
            </div>
          ) : debtors.length === 0 ? (
            <p className="py-5 text-sm" style={muted}>{t("Nobody owes you right now.")}</p>
          ) : (
            <ul className="ruled">
              {debtors.slice(0, 6).map((d) => (
                <li key={d.id}>
                  <Link to={`/credit?client=${d.id}`} className="row-link -mx-2 flex min-h-[3.75rem] items-center justify-between gap-4 rounded-lg px-2 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9375rem] font-semibold" style={{ color: "var(--text)" }}>{d.name}</span>
                      <span className="block text-[0.8125rem]" style={{ color: d.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>{pendingFor(d, t)}</span>
                    </span>
                    <span className="fig text-base font-semibold" style={{ color: "var(--text)" }}>{money(d.balance)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section data-tour="dash-activity" className="min-w-0">
          <SectionTitle to="/reports" link={t("nav.reports")}>{t("Recent activity")}</SectionTitle>
          {query.isPending ? <RowsSkeleton /> : !ready ? null : entries.length === 0 ? (
            <p className="py-5 text-sm" style={muted}>{t("No activity yet.")}</p>
          ) : (
            <ul className="ruled">
              {entries.slice(0, 6).map((entry) => {
                const paid = entry.kind === "pago";
                return (
                  <li key={entry.id} className="flex min-h-[3.75rem] items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0">
                      <span className="block truncate text-[0.9375rem]" style={{ color: "var(--text)" }}>{names[entry.client_id] || t("Client")}</span>
                      <span className="block text-[0.8125rem]" style={muted}>{t(paid ? "Payment" : "New debt")}, {t(relativeDay(entry.created_at, today, locale))}</span>
                    </span>
                    <span className="fig text-[0.9375rem] font-semibold" style={{ color: paid ? "var(--ok-text)" : "var(--text)" }}>{paid ? "− " : ""}{money(entry.amount)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function SectionTitle({ children, to, link }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b" style={{ borderColor: "var(--text)" }}>
      <h2 className="font-heading text-lg font-semibold" style={{ color: "var(--text)" }}>{children}</h2>
      <Link to={to} className="btn btn-text -mr-2">{link}</Link>
    </div>
  );
}
