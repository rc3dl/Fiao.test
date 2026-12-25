import React from "react";
import { Link } from "react-router-dom";
import { TrendingUp, Banknote, ArrowRight, Plus, ShoppingCart, Users } from "lucide-react";
import DebtBar from "@/components/shared/DebtBar";
import QueryNotice from "@/components/shared/QueryNotice";
import { yellowButton } from "@/components/shared/styles";
import { collectGroups, collectTitle, longToday, money, initials, pendingFor, relativeDay } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";

const card = { backgroundColor: "var(--surface)" };
const inner = { backgroundColor: "var(--white)", border: "1px solid var(--border-cream)" };

const NO_REMINDERS = { label: (_id) => "", unknown: false }; // la portada enseña datos inventados: no pregunta por recordatorios

// Dashboard pensado para el teléfono (Android). Usa exactamente los mismos datos que la versión web.
// La portada lo enseña dentro de un teléfono: ahí el saludo no es el título de la página (headingLevel="p").
/** @param {any} props */
export default function MobileDashboard({ headingLevel: Heading = "h1", name, query, overview, debtors, entries, names, lowStock, clients, today, reminders = NO_REMINDERS }) {
  const { t, locale } = useLanguage();
  const waiting = !query.data;
  const groups = collectGroups(debtors);
  const shown = groups.flatMap((g) => g.clients);

  return (
    <div className="px-4 pt-3 pb-4">
      <Heading className="fiao-greeting fiao-rise truncate font-extrabold text-white">{name || t("Your store")}</Heading>
      <p className="mt-0.5 text-sm text-white">{longToday(locale)}</p>

      <QueryNotice query={query} failed="Could not load your numbers:" className="mt-4" />

      {/* Resumen: la deuda pendiente manda */}
      <div data-tour="dash-stats" className="mt-4">
        <section className="fiao-hero fiao-stitch" style={card}>
          <p className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] uppercase" style={{ color: "var(--text-muted)" }}>
            <TrendingUp className="w-3.5 h-3.5" style={{ color: "var(--accent-text)" }} />
            {t("Outstanding Debt")}
          </p>
          <p className={`mt-2 font-extrabold leading-none ${query.isPending ? "fiao-skeleton" : ""}`} style={{ fontSize: "clamp(1.7rem, 8.6vw, 2.4rem)", color: "var(--text)", fontFamily: "Poppins" }}>
            <span className="fiao-marker">{waiting ? "—" : money(overview.outstanding)}</span>
          </p>
          {!waiting && overview.outstanding > 0 && <div className="mt-5"><DebtBar total={overview.outstanding} overdue={overview.overdue} overdueCustomers={overview.overdueCustomers} /></div>}
          <div className="grid grid-cols-2 gap-3 mt-5">
            <div className="rounded-2xl p-3" style={inner}>
              <Banknote className="w-4 h-4 mb-1.5" style={{ color: "var(--ok-text)" }} />
              <p className="font-bold text-lg leading-tight" style={{ color: "var(--text)" }}>{waiting ? "—" : money(overview.paymentsToday)}</p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{t("Payments Today")}</p>
            </div>
            <div className="rounded-2xl p-3" style={inner}>
              <Users className="w-4 h-4 mb-1.5" style={{ color: "var(--accent-text)" }} />
              <p className="font-bold text-lg leading-tight" style={{ color: "var(--text)" }}>{waiting ? "—" : overview.customersWithDebt}</p>
              <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{t("Customers with Debt")}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Lo más frecuente, sin buscarlo en el menú */}
      <div data-tour="dash-quick" className="mt-4 grid grid-cols-2 gap-2.5">
        <Link to="/credit?new=fiado" className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 text-[15px] font-bold" style={yellowButton}>
          <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {t("Add a fiado")}
        </Link>
        <Link to="/credit?new=pago" className="inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border-2 border-white/70 px-3 text-[15px] font-bold text-white">
          <Banknote className="h-4 w-4" aria-hidden="true" /> {t("Register Payment")}
        </Link>
      </div>

      {lowStock.length > 0 && (
        <Link to="/products" className="mt-4 rounded-3xl px-4 py-3 flex items-center justify-between gap-3" style={{ backgroundColor: "var(--warn-bg)" }}>
          <p className="text-sm font-semibold" style={{ color: "var(--warn-text)" }}>
            {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low:")}{" "}
            {lowStock.slice(0, 2).map((p) => p.name).join(", ")}
            {lowStock.length > 2 ? ` ${t("and {count} more", { count: lowStock.length - 2 })}` : ""}
          </p>
          <ArrowRight className="w-4 h-4 flex-shrink-0" style={{ color: "var(--warn-text)" }} />
        </Link>
      )}

      {!waiting && (
        <>
          {/* A quién cobrar: carrusel con tarjetas */}
          <div data-tour="dash-collect" className="mt-7">
            <div className="flex flex-wrap items-center justify-between gap-x-3 mb-3 px-1">
              <h2 className="text-white font-bold text-lg" style={{ fontFamily: "Poppins" }}>{t(collectTitle(groups))}</h2>
              <Link to="/clients" className="fiao-more text-sm font-semibold flex items-center gap-1 text-white/90">
                {t("All clients")} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {debtors.length === 0 ? (
              <p className="rounded-3xl p-4 text-sm" style={{ ...card, color: "var(--text-muted)" }}>
                {clients.length === 0 ? t("Add your first customer to get started.") : t("Nobody owes you right now. 🎉")}
              </p>
            ) : (
              <div className="fiao-snap -mx-4 px-4">
                {shown.map((d) => (
                  <Link key={d.id} to={`/credit?client=${d.id}&new=pago`} className="fiao-debtor" style={card}>
                    <div className="flex items-center gap-3">
                      <span className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold text-white flex-shrink-0" style={{ backgroundColor: "#B91C1C" }}>
                        {initials(d.name)}
                      </span>
                      <p className="text-sm font-bold truncate" style={{ color: "var(--text)" }}>{d.name}</p>
                    </div>
                    <p className="mt-3 text-2xl font-extrabold" style={{ color: "var(--accent-text)", fontFamily: "Poppins" }}>{money(d.balance)}</p>
                    <p className="text-xs mt-0.5" style={{ color: d.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>
                      {pendingFor(d, t)}
                    </p>
                    {reminders.label(d.id) && <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{reminders.label(d.id)}</p>}
                  </Link>
                ))}
                {debtors.length > shown.length && (
                  <Link to="/credit?new=pago" className="fiao-debtor flex items-center justify-center text-sm font-bold" style={{ ...card, color: "var(--accent-text)" }}>{t("and {count} more", { count: debtors.length - shown.length })}</Link>
                )}
              </div>
            )}
            {reminders.unknown && debtors.length > 0 && <p className="mt-2 px-1 text-xs text-white">{t("We could not check who you already reminded.")}</p>}
          </div>

          {/* Actividad reciente */}
          <div data-tour="dash-activity" className="mt-7 rounded-3xl p-4" style={card}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-lg" style={{ color: "var(--text)", fontFamily: "Poppins" }}>{t("Recent activity")}</h2>
              <Link to="/credit" className="fiao-more text-sm font-semibold flex items-center gap-1" style={{ color: "var(--accent-text)" }}>
                {t("Debts & payments")} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {entries.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>{t("No activity yet.")}</p>
            ) : (
              <ul className="space-y-2">
                {entries.slice(0, 5).map((a) => {
                  const paid = a.kind === "pago";
                  const Icon = paid ? Banknote : ShoppingCart;
                  return (
                    <li key={a.id} className="flex items-center gap-3 p-3 rounded-2xl" style={inner}>
                      <span className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: paid ? "var(--ok-bg)" : "var(--warn-bg)" }}>
                        <Icon className="w-4 h-4" style={{ color: paid ? "var(--ok-text)" : "var(--warn-text)" }} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold truncate" style={{ color: "var(--text)" }}>{names[a.client_id] || t("Client")}</p>
                        <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                          {paid ? t("Paid") : t("New debt")} · {t(relativeDay(a.created_at, today, locale))}
                        </p>
                      </div>
                      <span className="text-sm font-bold" style={{ color: paid ? "var(--ok-text)" : "var(--text)" }}>
                        {paid ? "− " : ""}{money(a.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}
