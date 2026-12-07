import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Wallet, Package, Users, BarChart3, AlertTriangle, ArrowRight } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { fetchDashboard } from "@/api/dashboardApi";
import { money, summarize, rankDebtors, relativeDay, todayPanama, firstName } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";
import MobileDashboard from "@/native/MobileDashboard";

// Accesos rápidos: solo destinos reales de la aplicación (el menú lateral ya cubre la navegación).
const QUICK_LINKS = [
  { label: "Debts & payments", path: "/credit", icon: Wallet },
  { label: "Clients", path: "/clients", icon: Users },
  { label: "Products", path: "/products", icon: Package },
  { label: "Reports", path: "/reports", icon: BarChart3 },
];
const card = { backgroundColor: "var(--surface)", border: "1px solid var(--card-border)" };

export default function Dashboard() {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const { data, isLoading, isError, error, refetch } = useQuery({ queryKey: ["dashboard"], queryFn: fetchDashboard });
  const clients = data?.clients ?? [];
  const entries = data?.entries ?? [];
  const names = data?.names ?? {};
  const lowStock = data?.lowStock ?? [];
  const today = todayPanama();
  const overview = useMemo(() => summarize(clients, entries), [clients, entries]);
  const debtors = useMemo(() => rankDebtors(clients), [clients]);
  const name = user?.store_name || firstName(user?.full_name);
  const dash = (value) => (isLoading || isError ? "—" : value);
  const locale = language === "es" ? "es-PA" : "en-GB";
  // Panamá no usa horario de verano (UTC-5): el día de "today" se formatea en su zona horaria.
  const dateLabel = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "America/Panama" }).format(new Date(`${today}T12:00:00-05:00`));
  const stats = [
    { label: "Outstanding Debt", value: dash(money(overview.outstanding)), color: "var(--fiao-text-primary)" },
    { label: "Payments Today", value: dash(money(overview.paymentsToday)), color: "var(--fiao-success)" },
    { label: "Customers with Debt", value: dash(overview.customersWithDebt), color: "var(--fiao-text-primary)" },
    { label: "Overdue", value: dash(overview.overdueCustomers), color: overview.overdueCustomers > 0 && !isLoading && !isError ? "var(--fiao-danger)" : "var(--fiao-text-primary)" },
  ];
  // Pequeño dato en vivo bajo algunos accesos rápidos.
  const hints = isLoading || isError ? {} : {
    "/credit": overview.overdueCustomers > 0 ? t(`${overview.overdueCustomers} overdue`) : "",
    "/clients": t(`${clients.length} ${clients.length === 1 ? "customer" : "customers"}`),
    "/products": lowStock.length > 0 ? t(`${lowStock.length} running low`) : "",
  };

  // Android: presentación propia para el teléfono (mismos datos, otro diseño).
  if (IS_NATIVE) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
        <Navbar />
        <main className="flex-1">
          <MobileDashboard name={name} isLoading={isLoading} isError={isError} error={error} refetch={refetch}
            overview={overview} debtors={debtors} entries={entries} names={names} lowStock={lowStock} clients={clients} today={today} />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          {/* Cabecera: comercio y día */}
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
              <h1 className="fx-h1 on-page">{name ? t(`Welcome back, ${name} 👋`) : t("Welcome back 👋")}</h1>
              <p className="fx-small on-page-muted mt-1">{t("Manage your fiado, manage your business. Here's your overview for today.")}</p>
            </div>
            <p className="fx-small on-page-muted first-letter:capitalize">{dateLabel}</p>
          </div>

          {isError && (
            <div role="alert" className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ backgroundColor: "var(--bad-bg)", border: "1px solid var(--bad-text)" }}>
              <p className="text-sm font-semibold" style={{ color: "var(--bad-text)" }}>{t("Could not load your numbers:")} {t(error.message)}</p>
              <button type="button" onClick={() => refetch()} className="fx-btn fx-btn--primary">{t("Try again")}</button>
            </div>
          )}

          {/* Resumen: una sola franja con las cuatro cifras (no cuatro tarjetas) */}
          <div data-tour="dash-stats" className="mb-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl lg:grid-cols-4" style={{ backgroundColor: "var(--fiao-border-panel)", border: "1px solid var(--fiao-border-panel)" }}>
            {stats.map((s) => (
              <div key={s.label} className="px-4 py-4 sm:px-5" style={{ backgroundColor: "var(--surface)" }}>
                <p className="fx-small" style={{ color: "var(--text-muted)" }}>{t(s.label)}</p>
                <p className="fx-num mt-1 whitespace-nowrap text-xl font-bold sm:text-2xl" style={{ color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>

          {/* Inventario bajo: fila discreta con enlace, no un banner de color */}
          {lowStock.length > 0 && (
            <Link to="/products" className="mb-6 flex items-center justify-between gap-3 rounded-xl px-4 py-3" style={{ ...card, borderLeft: "4px solid var(--fiao-warning)" }}>
              <p className="flex items-start gap-2 text-sm" style={{ color: "var(--text)" }}>
                <AlertTriangle className="mt-0.5 h-4 w-4 flex-shrink-0" style={{ color: "var(--fiao-warning)" }} aria-hidden="true" />
                <span>{lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low:")} {lowStock.slice(0, 3).map((p) => p.name).join(", ")}{lowStock.length > 3 ? ` ${t(`and ${lowStock.length - 3} more`)}` : ""}</span>
              </p>
              <ArrowRight className="h-4 w-4 flex-shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
            </Link>
          )}

          {/* A quién cobrar + Actividad reciente */}
          {!isLoading && !isError && (
            <div className="grid gap-5 lg:grid-cols-2">
              <section data-tour="dash-collect" className="rounded-2xl p-5" style={card}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="fx-h3" style={{ color: "var(--text)" }}>{t("Who to collect")}</h2>
                  <Link to="/clients" className="fx-link inline-flex items-center gap-1 text-sm">{t("All clients")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                </div>
                {debtors.length === 0 ? (
                  <p className="pt-2 text-sm" style={{ color: "var(--text-faint)" }}>{clients.length === 0 ? t("Add your first customer to get started.") : t("Nobody owes you right now. 🎉")}</p>
                ) : (
                  <ul>{debtors.slice(0, 5).map((d) => (
                    <li key={d.id} style={{ borderTop: "1px solid var(--border-cream)" }}>
                      <Link to="/clients" className="flex items-center justify-between gap-3 py-3">
                        <div className="min-w-0"><p className="truncate text-sm font-semibold" style={{ color: "var(--text)" }}>{d.name}</p><p className="text-xs" style={{ color: d.overdue > 0 ? "var(--bad-text)" : "var(--text-faint)" }}>{d.overdue > 0 ? t(`Overdue ${money(d.overdue)}`) : d.daysPending > 0 ? t(`Pending for ${d.daysPending} ${d.daysPending === 1 ? "day" : "days"}`) : t("Pending since today")}</p></div>
                        <span className="fx-num text-sm font-bold" style={{ color: "var(--accent-text)" }}>{money(d.balance)}</span>
                      </Link>
                    </li>
                  ))}</ul>
                )}
              </section>

              <section data-tour="dash-activity" className="rounded-2xl p-5" style={card}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <h2 className="fx-h3" style={{ color: "var(--text)" }}>{t("Recent activity")}</h2>
                  <Link to="/credit" className="fx-link inline-flex items-center gap-1 text-sm">{t("Debts & payments")} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /></Link>
                </div>
                {entries.length === 0 ? (
                  <p className="pt-2 text-sm" style={{ color: "var(--text-faint)" }}>{t("No activity yet.")}</p>
                ) : (
                  <ul>{entries.slice(0, 5).map((a) => (
                    <li key={a.id} className="flex items-center justify-between gap-3 py-3" style={{ borderTop: "1px solid var(--border-cream)" }}>
                      <div className="min-w-0"><p className="truncate text-sm font-semibold" style={{ color: "var(--text)" }}>{names[a.client_id] || t("Client")}</p><p className="text-xs" style={{ color: "var(--text-faint)" }}>{a.kind === "pago" ? t("Paid") : t("New debt")} · {t(relativeDay(a.created_at, today, locale))}</p></div>
                      <span className="fx-num text-sm font-bold" style={{ color: a.kind === "pago" ? "var(--ok-text)" : "var(--text)" }}>{a.kind === "pago" ? "− " : ""}{money(a.amount)}</span>
                    </li>
                  ))}</ul>
                )}
              </section>
            </div>
          )}

          {/* Accesos rápidos */}
          <section className="mt-6">
            <h2 className="fx-label on-page mb-3">{t("Quick access")}</h2>
            <div data-tour="dash-quick" className="flex flex-wrap gap-2">
              {QUICK_LINKS.map((q) => (
                <Link key={q.path} to={q.path} className="fx-btn fx-btn--secondary"><q.icon className="h-4 w-4" aria-hidden="true" />{t(q.label)}{hints[q.path] && <span className="fx-caption fx-text-secondary">· {hints[q.path]}</span>}</Link>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
