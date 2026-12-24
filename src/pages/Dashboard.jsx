import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import QueryNotice from "@/components/shared/QueryNotice";
import { Wallet, Package, Users, BarChart3, Mail, Banknote, AlertTriangle, ArrowRight } from "lucide-react";
import ActivityList from "@/components/shared/ActivityList";
import Avatar from "@/components/shared/Avatar";
import PageHeading from "@/components/shared/PageHeading";
import { cardStyle as card, innerCardStyle as inner } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDashboard } from "@/api/dashboardApi";
import { money, pendingFor, summarize, rankDebtors, todayPanama, firstName } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";
import MobileDashboard from "@/native/MobileDashboard";

const QUICK_LINKS = [
  { label: "Credit", path: "/credit", icon: Wallet, desc: "Manage customer debts and register payments." },
  { label: "Products", path: "/products", icon: Package, desc: "Keep your inventory exact and get restock alerts." },
  { label: "Clients", path: "/clients", icon: Users, desc: "Register customers and see who owes at a glance." },
  { label: "Reports", path: "/reports", icon: BarChart3, desc: "Track cash flow and business activity." },
  { label: "Contact", path: "/contact", icon: Mail, desc: "Get help and check the FAQs." },
];

// Mientras no hay datos se muestra "—", nunca un cero que parecería real.
const EMPTY = { clients: [], entries: [], names: {}, lowStock: [] };

export default function Dashboard() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const query = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });
  const { clients, entries, names, lowStock } = query.data ?? EMPTY;
  const ready = Boolean(query.data);
  const today = todayPanama();

  const overview = useMemo(() => summarize(clients, entries, today), [clients, entries, today]);
  const debtors = useMemo(() => rankDebtors(clients), [clients]);

  const name = user?.store_name || firstName(user?.full_name);
  const dash = (value) => (ready ? value : "—");

  // Pequeño dato en vivo bajo algunos accesos rápidos.
  const hints = !ready ? {} : {
    "/credit": overview.overdueCustomers > 0 ? t("{count} overdue", { count: overview.overdueCustomers }) : "",
    "/clients": t(clients.length === 1 ? "1 customer" : "{count} customers", { count: clients.length }),
    "/products": lowStock.length > 0 ? t("{count} running low", { count: lowStock.length }) : "",
  };

  // Android: presentación propia para el teléfono (mismos datos, otro diseño).
  if (IS_NATIVE) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
        <Navbar />
        <main className="flex-1">
          <MobileDashboard
            name={name} query={query}
            overview={overview} debtors={debtors} entries={entries} names={names}
            lowStock={lowStock} clients={clients} today={today}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          <PageHeading
            title={name ? t("Welcome back, {name} 👋", { name }) : t("Welcome back 👋")}
            lead={t("Manage your fiado, manage your business. Here's your overview for today.")}
          />

          <QueryNotice query={query} failed="Could not load your numbers:" />

          {/* Low stock alert */}
          {lowStock.length > 0 && (
            <Link to="/products" className="mb-6 rounded-2xl px-5 py-4 flex items-center justify-between gap-3" style={{ backgroundColor: "var(--warn-bg)" }}>
              <p className="min-w-0 break-words text-sm font-semibold" style={{ color: "var(--warn-text)" }}>
                {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low:")}{" "}
                {lowStock.slice(0, 3).map((p) => p.name).join(", ")}
                {lowStock.length > 3 ? ` ${t("and {count} more", { count: lowStock.length - 3 })}` : ""}
              </p>
              <ArrowRight className="w-4 h-4 flex-shrink-0" style={{ color: "var(--warn-text)" }} />
            </Link>
          )}

          {/* La cifra que más importa va resaltada, como en la app Android */}
          <div data-tour="dash-stats" className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)]">
            <section className="fiao-stitch col-span-2 flex min-w-0 flex-col justify-center rounded-[28px] px-7 py-7 sm:px-9 lg:col-span-1 lg:py-9" style={card}>
              <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>{t("Outstanding Debt")}</h2>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-4">
                <p className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl" style={{ color: "var(--text)" }}>
                  <span className="fiao-marker">{dash(money(overview.outstanding))}</span>
                </p>
                {ready && overview.overdueCustomers > 0 && (
                  <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold" style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>
                    <AlertTriangle className="h-4 w-4" aria-hidden="true" /> {t("{count} overdue", { count: overview.overdueCustomers })}
                  </span>
                )}
              </div>
            </section>
            <Stat icon={Banknote} tone="ok" label={t("Payments Today")} value={dash(money(overview.paymentsToday))} />
            <Stat icon={Users} tone="warn" label={t("Customers with Debt")} value={dash(overview.customersWithDebt)} />
          </div>

          {/* To collect + Recent activity */}
          {ready && (
            <div className="mb-8 grid gap-4 lg:grid-cols-2">
              <div data-tour="dash-collect" className="min-w-0 rounded-2xl p-5" style={card}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bold text-lg" style={{ color: "var(--text)" }}>{t("Who to collect")}</h2>
                  <Link to="/clients" className="text-sm font-semibold flex min-h-11 items-center gap-1" style={{ color: "var(--accent-text)" }}>
                    {t("All clients")} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                {debtors.length === 0 ? (
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    {clients.length === 0 ? t("Add your first customer to get started.") : t("Nobody owes you right now. 🎉")}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {debtors.slice(0, 5).map((d) => (
                      <Link key={d.id} to={`/credit?client=${d.id}`} className="fiao-link flex min-h-[3.75rem] items-center gap-3 rounded-xl px-3 py-2" style={inner}>
                        <Avatar name={d.name} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate" style={{ color: "var(--text)" }}>{d.name}</p>
                          <p className="text-xs" style={{ color: d.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>
                            {pendingFor(d, t)}
                          </p>
                        </div>
                        <span className="text-sm font-bold whitespace-nowrap" style={{ color: "var(--accent-text)" }}>{money(d.balance)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div data-tour="dash-activity" className="min-w-0 rounded-2xl p-5" style={card}>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-bold text-lg" style={{ color: "var(--text)" }}>{t("Recent activity")}</h2>
                  <Link to="/credit" className="text-sm font-semibold flex min-h-11 items-center gap-1" style={{ color: "var(--accent-text)" }}>
                    {t("Debts & payments")} <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <ActivityList entries={entries} names={names} today={today} />
              </div>
            </div>
          )}

          {/* Quick access */}
          <h2 className="mb-4 text-xl font-bold text-white">{t("Quick access")}</h2>
          <div data-tour="dash-quick" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-6">
            {QUICK_LINKS.map((q, index) => (
              <Link key={q.path} to={q.path} style={card}
                className={`group flex min-w-0 flex-col gap-3 rounded-2xl p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:flex-row sm:p-5 motion-reduce:transform-none ${index < 3 ? "lg:col-span-2" : "lg:col-span-3"} ${index === 4 ? "max-lg:col-span-2" : ""}`}>
                <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl" style={{ backgroundColor: "#B91C1C" }}>
                  <q.icon className="h-5 w-5 text-white" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-base font-bold" style={{ color: "var(--text)" }}>{t(q.label)}</span>
                    <ArrowRight className="h-4 w-4 flex-shrink-0 transition-transform group-hover:translate-x-1 motion-reduce:transform-none" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
                  </span>
                  <span className="mt-1 hidden text-sm sm:block" style={{ color: "var(--text-muted)" }}>{t(q.desc)}</span>
                  {hints[q.path] && <span className="mt-1 block text-xs font-semibold" style={{ color: "var(--accent-text)" }}>{hints[q.path]}</span>}
                </span>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function Stat({ icon: Icon, tone, label, value }) {
  return (
    <div className="flex min-w-0 flex-col justify-between gap-4 rounded-2xl p-4 sm:p-5" style={card}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="break-words text-xl font-bold leading-tight sm:text-2xl" style={{ color: "var(--text)" }}>{value}</p>
        <p className="mt-0.5 text-[0.8125rem]" style={{ color: "var(--text-muted)" }}>{label}</p>
      </div>
    </div>
  );
}
