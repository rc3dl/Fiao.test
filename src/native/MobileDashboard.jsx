import React from "react";
import { Link } from "react-router-dom";
import { Banknote, ArrowRight, Plus, ShoppingCart } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import AllSettled from "@/components/shared/AllSettled";
import OwedSince from "@/components/shared/OwedSince";
import { OwedBar } from "@/components/shared/DebtBar";
import QueryNotice from "@/components/shared/QueryNotice";
import { yellowButton } from "@/components/shared/styles";
import { collectGroups, collectTitle, longToday, money, relativeDay } from "@/lib/credit";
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
  const owed = !waiting && overview.outstanding > 0;

  return (
    <div className="px-4 pt-3 pb-4">
      <Heading className="fiao-greeting fiao-rise truncate font-extrabold text-white">{name || t("Your store")}</Heading>
      <p className="mt-0.5 text-sm text-white">{longToday(locale)}</p>

      <QueryNotice query={query} failed="Could not load your numbers:" className="mt-4" />

      {/* Resumen: la deuda pendiente manda */}
      <div data-tour="dash-stats" className="mt-4">
        <section className="fiao-hero fiao-stitch" style={card}>
          <p className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>{t("Outstanding Debt")}</p>
          <p className={`mt-1.5 font-extrabold leading-none ${query.isPending ? "fiao-skeleton" : ""}`} style={{ fontSize: "clamp(1.7rem, 8.6vw, 2.4rem)", color: "var(--text)", fontFamily: "var(--font-display)" }}>
            <span className="fiao-marker">{waiting ? "—" : money(overview.outstanding)}</span>
          </p>
          {owed && <div className="mt-4"><OwedBar total={overview.outstanding} overdue={overview.overdue} /></div>}
          <dl className="fiao-ruled mt-2 text-sm">
            {owed && (
              <>
                <Row dot="var(--accent-text)" label={t("Overdue")} detail={overview.overdue > 0 ? t(overview.overdueCustomers === 1 ? "1 customer" : "{count} customers", { count: overview.overdueCustomers }) : ""} value={money(overview.overdue)} color={overview.overdue > 0 ? "var(--bad-text)" : undefined} />
                <Row dot="#F9D103" label={t("Not due yet")} value={money(Math.max(0, overview.outstanding - overview.overdue))} />
              </>
            )}
            <Row label={t("Payments Today")} value={waiting ? "—" : money(overview.paymentsToday)} color="var(--ok-text)" />
            <Row label={t("Customers with Debt")} value={waiting ? "—" : overview.customersWithDebt} />
          </dl>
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

      {!waiting && (
        <>
          {/* A quién cobrar: los mismos grupos y renglones que en la web */}
          <div data-tour="dash-collect" className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 mb-2.5 px-1">
              <h2 className="text-white font-bold text-lg" style={{ fontFamily: "var(--font-heading)" }}>{t(collectTitle(groups))}</h2>
              <Link to="/clients" className="fiao-more text-sm font-semibold flex items-center gap-1 text-white/90">
                {t("All clients")} <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            {debtors.length === 0 ? (
              <div className="rounded-3xl p-5 text-sm" style={card}>
                {clients.length === 0 ? <p style={{ color: "var(--text-muted)" }}>{t("Add your first customer to get started.")}</p> : <AllSettled />}
              </div>
            ) : (
              <div className="space-y-4 rounded-3xl px-4 py-4" style={card}>
                {groups.map((g) => (
                  <div key={g.key}>
                    <h3 className="flex items-center justify-between gap-3 text-sm font-semibold" style={{ color: g.key === "late" ? "var(--bad-text)" : "var(--text-muted)" }}>
                      {t(g.title)} <span className="fiao-num">{g.count}</span>
                    </h3>
                    <ul className="fiao-ruled mt-1">
                      {g.clients.map((d) => (
                        <li key={d.id}>
                          <Link to={`/credit?client=${d.id}&new=pago`} className="flex min-h-16 items-center gap-3 py-2.5">
                            <Avatar name={d.name} className="h-10 w-10 text-xs" />
                            <span className="min-w-0 flex-1">
                              <span className="line-clamp-2 break-words text-sm font-semibold leading-snug" style={{ color: "var(--text)" }}>{d.name}</span>
                              <OwedSince client={d} short />
                              {reminders.label(d.id) && <span className="block text-xs" style={{ color: "var(--text-muted)" }}>{reminders.label(d.id)}</span>}
                            </span>
                            <span className="fiao-num whitespace-nowrap text-base font-bold" style={{ color: "var(--text)" }}>{money(d.balance)}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                    {g.count > g.clients.length && <Link to="/credit?new=pago" className="inline-flex min-h-12 items-center text-sm font-bold" style={{ color: "var(--accent-text)" }}>{t("and {count} more", { count: g.count - g.clients.length })}</Link>}
                  </div>
                ))}
              </div>
            )}
            {reminders.unknown && debtors.length > 0 && <p className="mt-2 px-1 text-xs text-white">{t("We could not check who you already reminded.")}</p>}
          </div>

          {lowStock.length > 0 && (
            <Link to="/products" className="mt-4 rounded-3xl px-4 py-3 flex items-center justify-between gap-3" style={{ backgroundColor: "var(--warn-bg)" }}>
              <p className="text-sm font-semibold" style={{ color: "var(--warn-text)" }}>
                {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low:")}{locale.startsWith("zh") ? "" : " "}
                {lowStock.slice(0, 2).map((p) => p.name).join(", ")}
                {lowStock.length > 2 ? ` ${t("and {count} more", { count: lowStock.length - 2 })}` : ""}
              </p>
              <ArrowRight className="w-4 h-4 flex-shrink-0" style={{ color: "var(--warn-text)" }} />
            </Link>
          )}

          {/* Actividad reciente */}
          <div data-tour="dash-activity" className="mt-7 rounded-3xl p-4" style={card}>
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-lg" style={{ color: "var(--text)", fontFamily: "var(--font-heading)" }}>{t("Recent activity")}</h2>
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
                          {paid ? t("Payment received") : t("New debt")} · {t(relativeDay(a.created_at, today, locale))}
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

// Renglón del resumen: qué es a la izquierda y cuánto a la derecha.
/** @param {{ dot?: string, label: string, detail?: string, value: React.ReactNode, color?: string }} props */
function Row({ dot, label, detail, value, color = "var(--text)" }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="flex min-w-0 items-baseline gap-2" style={{ color: "var(--text)" }}>
        {dot && <span aria-hidden="true" className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: dot }} />}
        <span>{label}{detail && <span style={{ color: "var(--text-muted)" }}> · {detail}</span>}</span>
      </dt>
      <dd className="fiao-num whitespace-nowrap font-bold" style={{ color }}>{value}</dd>
    </div>
  );
}
