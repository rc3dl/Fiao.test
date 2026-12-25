import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QueryNotice from "@/components/shared/QueryNotice";
import { ArrowRight, Banknote, Package, Plus } from "lucide-react";
import ActivityList from "@/components/shared/ActivityList";
import Avatar from "@/components/shared/Avatar";
import BrandRing from "@/components/shared/BrandRing";
import DebtBar from "@/components/shared/DebtBar";
import PageHeading from "@/components/shared/PageHeading";
import { cardStyle as card, innerCardStyle as inner, yellowButton } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDashboard } from "@/api/dashboardApi";
import { collectGroups, collectTitle, longToday, money, pendingFor, summarize, rankDebtors, todayPanama, firstName } from "@/lib/credit";
import { formatQty } from "@/lib/products";
import { useLastReminders } from "@/lib/useLastReminders";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";
import MobileDashboard from "@/native/MobileDashboard";

// Mientras no hay datos se muestra "—", nunca un cero que parecería real.
const EMPTY = { clients: [], entries: [], names: {}, lowStock: [] };

export default function Dashboard() {
  const { t, locale } = useLanguage();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });
  const { clients, entries, names, lowStock } = query.data ?? EMPTY;
  const ready = Boolean(query.data);
  const today = todayPanama();

  const overview = useMemo(() => summarize(clients, entries, today), [clients, entries, today]);
  const debtors = useMemo(() => rankDebtors(clients), [clients]);
  const groups = useMemo(() => collectGroups(debtors), [debtors]);
  const reminders = useLastReminders();

  const name = user?.store_name || firstName(user?.full_name);
  const dash = (value) => (ready ? value : "—");

  // Android: presentación propia para el teléfono (mismos datos, otro diseño).
  if (IS_NATIVE) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
        <Navbar />
        <main className="flex-1">
          <MobileDashboard
            name={name} query={query}
            overview={overview} debtors={debtors} entries={entries} names={names} reminders={reminders}
            lowStock={lowStock} clients={clients} today={today}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="relative flex-1 overflow-hidden">
        <BrandRing size={620} color="var(--page-ring)" className="-right-80 -top-40 sm:-right-56" />
        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <PageHeading title={name || t("Your store")} lead={longToday(locale)}>
            <div data-tour="dash-quick" className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-shrink-0">
              <Link to="/credit?new=fiado" className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-sm font-bold sm:px-6" style={yellowButton}>
                <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {t("Add a fiado")}
              </Link>
              <Link to="/credit?new=pago" className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-white/70 px-3 text-sm font-bold text-white hover:bg-white/10 sm:px-6">
                <Banknote className="h-4 w-4" aria-hidden="true" /> {t("Register Payment")}
              </Link>
            </div>
          </PageHeading>

          <QueryNotice query={query} failed="Could not load your numbers:" />

          {/* La cifra que más importa, y de ella cuánto ya venció */}
          <section data-tour="dash-stats" className="fiao-stitch grid rounded-[28px] lg:grid-cols-[minmax(0,1fr)_17rem]" style={card}>
            <div className="min-w-0 px-7 pb-6 pt-7 sm:px-10 sm:pb-9 sm:pt-9">
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>{t("Outstanding Debt")}</h2>
              <p className="fiao-num mb-6 mt-2 text-[2.6rem] font-extrabold leading-tight tracking-tight sm:text-6xl" style={{ color: "var(--text)" }}>
                <span className="fiao-marker">{dash(money(overview.outstanding))}</span>
              </p>
              {ready && overview.outstanding > 0 && <DebtBar total={overview.outstanding} overdue={overview.overdue} overdueCustomers={overview.overdueCustomers} />}
            </div>
            <dl className="mx-7 mb-7 grid grid-cols-2 gap-5 border-t-[1.5px] border-dashed pt-5 sm:mx-10 lg:my-9 lg:ml-0 lg:mr-10 lg:grid-cols-1 lg:content-center lg:gap-7 lg:border-l-[1.5px] lg:border-t-0 lg:pl-8 lg:pt-0" style={{ borderColor: "var(--field-border)" }}>
              <Figure label={t("Payments Today")} value={dash(money(overview.paymentsToday))} color="var(--ok-text)" />
              <Figure label={t("Customers with Debt")} value={dash(overview.customersWithDebt)} />
            </dl>
          </section>

          {ready && (
            <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <section data-tour="dash-collect" className="min-w-0 rounded-[28px] p-5 sm:p-6" style={card}>
                <PanelTitle to="/clients" link={t("All clients")}>{t(collectTitle(groups))}</PanelTitle>
                {debtors.length === 0 ? (
                  <>
                    <p style={{ color: "var(--text-muted)" }}>{clients.length === 0 ? t("Add your first customer to get started.") : t("Nobody owes you right now. 🎉")}</p>
                    {clients.length === 0 && <Link to="/clients" className="mt-4 inline-flex min-h-11 items-center rounded-full px-5 text-sm font-bold" style={yellowButton}>{t("Go to Clients")}</Link>}
                  </>
                ) : (
                  <div className="space-y-4">
                    {groups.map((g) => (
                      <div key={g.key}>
                        <h3 className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold" style={{ color: g.key === "late" ? "var(--bad-text)" : "var(--text-muted)" }}>
                          {t(g.title)} <span className="fiao-num">{g.count}</span>
                        </h3>
                        <ul className="space-y-2">
                          {g.clients.map((d) => (
                            <li key={d.id}>
                              <Link to={`/credit?client=${d.id}&new=pago`} className="fiao-link flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2.5 sm:px-4" style={inner}>
                                <Avatar name={d.name} className="h-10 w-10 text-xs" />
                                <span className="min-w-0 flex-1">
                                  <span className="line-clamp-2 break-words font-semibold leading-snug" style={{ color: "var(--text)" }}>{d.name}</span>
                                  <span className="block text-xs" style={{ color: d.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>{pendingFor(d, t)}</span>
                                  {reminders.label(d.id) && <span className="block text-xs" style={{ color: "var(--text-muted)" }}>{reminders.label(d.id)}</span>}
                                </span>
                                <span className="fiao-num whitespace-nowrap text-base font-bold" style={{ color: "var(--text)" }}>{money(d.balance)}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                        {g.count > g.clients.length && <Link to="/credit?new=pago" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold hover:underline" style={{ color: "var(--accent-text)" }}>{t("and {count} more", { count: g.count - g.clients.length })}</Link>}
                      </div>
                    ))}
                    {reminders.unknown && <p className="text-xs" style={{ color: "var(--text-muted)" }}>{t("We could not check who you already reminded.")}</p>}
                  </div>
                )}
              </section>

              <section data-tour="dash-activity" className="min-w-0 rounded-[28px] p-5 sm:p-6" style={card}>
                <PanelTitle to="/reports" link={t("Reports")}>{t("Recent activity")}</PanelTitle>
                <ActivityList entries={entries} names={names} today={today} />
              </section>
            </div>
          )}

          {lowStock.length > 0 && (
            <section className="mt-9">
              <div className="mb-3 flex items-center justify-between gap-3 text-white">
                <h2 className="text-lg font-bold">{t("Running out")}</h2>
                <Link to="/products" className="flex min-h-11 items-center gap-1 text-sm font-semibold hover:underline">{t("Products")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
              </div>
              <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {lowStock.slice(0, 4).map((p) => {
                  const none = Number(p.stock) <= 0;
                  return (
                    <li key={p.id} className="flex min-w-0 items-center gap-3 rounded-2xl px-4 py-3" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
                      <Package className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">{p.name}</span>
                        <span className="block text-xs">{none ? t("Out of stock") : t("{stock} left (alert at {minimum})", { stock: formatQty(p.stock), minimum: formatQty(p.min_stock) })}</span>
                      </span>
                    </li>
                  );
                })}
              </ul>
              {lowStock.length > 4 && <p className="mt-2 text-sm text-white">{t("and {count} more", { count: lowStock.length - 4 })}</p>}
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Figure({ label, value, color = "var(--text)" }) {
  return (
    <div className="min-w-0">
      <dt className="text-[0.8125rem]" style={{ color: "var(--text-muted)" }}>{label}</dt>
      <dd className="fiao-num mt-0.5 break-words text-2xl font-bold leading-tight sm:text-[1.75rem]" style={{ color }}>{value}</dd>
    </div>
  );
}

function PanelTitle({ to, link, children }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-3">
      <h2 className="text-lg font-bold" style={{ color: "var(--text)" }}>{children}</h2>
      <Link to={to} className="flex min-h-11 flex-shrink-0 items-center gap-1 text-sm font-semibold hover:underline" style={{ color: "var(--accent-text)" }}>
        {link} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
