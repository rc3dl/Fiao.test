import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Chip from "@/components/shared/Chip";
import PageHeader from "@/components/shared/PageHeader";
import QueryState from "@/components/shared/QueryState";
import StatusBadge from "@/components/shared/StatusBadge";
import { muted } from "@/components/shared/styles";
import { FileText, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchLedger } from "@/api/creditApi";
import { describeEntry, money, todayPanama, shortYmd } from "@/lib/credit";
import { PRESETS, presetRange, buildReport, filterLabel, paginate, pageWindow, reportTables } from "@/lib/reports";
import { exportExcel, exportPdf } from "@/lib/reportExport";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";

const BREAKDOWN_COLORS = { Paid: "var(--ok-text)", Pending: "var(--yellow)", Overdue: "var(--accent-text)" };
// Lo vencido va rayado: se distingue de las otras barras sin depender del color.
const OVERDUE_FILL = "url(#report-overdue)";
const axisTick = { fill: "var(--text-muted)", fontSize: 12 };

// Texto del cambio porcentual con color: "good" cuando subir es bueno (cobros) y "bad" cuando subir es malo (deuda).
function Change({ change, suffix, upIsGood }) {
  const { t } = useLanguage();
  const { pct, label } = change;
  let color = "var(--text-muted)";
  if (pct === null) color = upIsGood ? "var(--ok-text)" : "var(--bad-text)";
  else if (pct > 0) color = upIsGood ? "var(--ok-text)" : "var(--bad-text)";
  else if (pct < 0) color = upIsGood ? "var(--bad-text)" : "var(--ok-text)";
  return (
    <span style={{ color }}>
      {t(label)}
      {label === "No change" ? "" : ` ${suffix}`}
    </span>
  );
}

export default function Reports() {
  const { t, language, locale } = useLanguage();
  const today = todayPanama();
  const initial = presetRange("month", today);
  const [draft, setDraft] = useState({ ...initial, filter: "all" });
  const [applied, setApplied] = useState({ ...initial, filter: "all" });
  const [page, setPage] = useState(1);
  const [formError, setFormError] = useState("");
  const [exporting, setExporting] = useState("");
  const [exportError, setExportError] = useState("");

  const query = useQuery({ queryKey: ["reports"], queryFn: fetchLedger });
  const { data } = query;
  const clients = data?.clients ?? [];

  const report = useMemo(
    () => (data ? buildReport({ clients: data.clients, entries: data.entries, names: data.names, ...applied, today, locale }) : null),
    [data, applied, today, locale]
  );
  const table = useMemo(() => paginate(report?.rows ?? [], page), [report, page]);

  const apply = () => {
    setFormError("");
    if (!draft.from || !draft.to) return setFormError("Choose both dates.");
    if (draft.from > draft.to) return setFormError("The start date must be before the end date.");
    setApplied({ ...draft });
    setPage(1);
  };
  const choosePreset = (key) => {
    const range = presetRange(key, today);
    setFormError("");
    setDraft({ ...draft, ...range });
    setApplied({ ...applied, ...range, filter: draft.filter });
    setPage(1);
  };
  const activePreset = PRESETS.find((p) => {
    const r = presetRange(p.key, today);
    return r.from === applied.from && r.to === applied.to;
  })?.key;

  const run = async (kind) => {
    setExportError("");
    setExporting(kind);
    try {
      const tables = reportTables(report, { filterLabel: t(filterLabel(clients, applied.filter)), language });
      const name = `fiao-report-${applied.from}-to-${applied.to}`;
      if (kind === "excel") exportExcel(tables, `${name}.xlsx`);
      else await exportPdf(tables, `${name}.pdf`);
    } catch (e) {
      console.error("Report export failed:", e);
      setExportError("Could not create the file. Try again.");
    } finally {
      setExporting("");
    }
  };

  const c = report?.cards;
  const hasChartData = report?.chart.some((b) => b.issued || b.received || b.overdue);
  const canExport = !!report && !exporting;
  const stats = c && [
    { label: "Active credit today", value: money(c.activeCredit), note: <Change change={c.activeCreditChange} suffix={t("since the start of the period")} upIsGood={false} /> },
    { label: "Collected in period", value: money(c.collected), note: <Change change={c.collectedChange} suffix={t("vs previous period")} upIsGood /> },
    {
      label: "Pending balances today",
      value: money(c.pending),
      note: (
        <span style={{ color: c.overdueCustomers > 0 ? "var(--bad-text)" : "var(--ok-text)" }}>
          {c.overdueCustomers > 0
            ? t(c.overdueCustomers === 1 ? "1 account overdue ({amount})" : "{count} accounts overdue ({amount})", { count: c.overdueCustomers, amount: money(c.overdueAmount) })
            : t("Nothing overdue")}
        </span>
      ),
    },
    {
      label: "Total customers",
      value: c.customers,
      note: <span style={muted}>{c.newCustomers > 0 ? t("+{count} new in this period", { count: c.newCustomers }) : t("No new customers")}</span>,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("FIA'O Reports")}
        action={
          <div data-tour="reports-export" className="flex w-full gap-2 sm:w-auto">
            <button type="button" onClick={() => run("pdf")} disabled={!canExport} className="btn btn-plain flex-1 sm:flex-none">
              <FileText className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> {exporting === "pdf" ? t("Creating...") : t("Export PDF")}
            </button>
            <button type="button" onClick={() => run("excel")} disabled={!canExport} className="btn btn-plain flex-1 sm:flex-none">
              <FileSpreadsheet className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> {exporting === "excel" ? t("Creating...") : t("Export Excel")}
            </button>
          </div>
        }
      >
        {t("Track credit activity, payments and overdue balances for any period.")}
      </PageHeader>

      {exportError && (
        <p role="alert" className="mb-4 rounded-lg px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>{t(exportError)}</p>
      )}

      <div data-tour="reports-filters" className="mb-6">
        <div className="mb-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {PRESETS.map((p) => (
            <Chip key={p.key} active={activePreset === p.key} onClick={() => choosePreset(p.key)}>{t(p.label)}</Chip>
          ))}
        </div>
        <div className="grid grid-cols-6 items-end gap-3 md:grid-cols-[minmax(0,11rem)_minmax(0,11rem)_minmax(0,18rem)_auto] md:justify-start">
          <label className="col-span-3 block min-w-0 md:col-span-1">
            <span className="field-label">{t("From")}</span>
            <input type="date" max={today} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} className="field min-w-0" />
          </label>
          <label className="col-span-3 block min-w-0 md:col-span-1">
            <span className="field-label">{t("To")}</span>
            <input type="date" max={today} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} className="field min-w-0" />
          </label>
          <label className="col-span-4 block min-w-0 md:col-span-1">
            <span className="field-label">{t("nav.clients")}</span>
            <select value={draft.filter} onChange={(e) => setDraft({ ...draft, filter: e.target.value })} className="field">
              <option value="all">{t("All customers")}</option>
              <optgroup label={t("By status")}>
                <option value="status:On Time">{t("On Time")}</option>
                <option value="status:Pending">{t("Pending")}</option>
                <option value="status:Overdue">{t("Overdue")}</option>
              </optgroup>
              <optgroup label={t("One customer")}>
                {clients.map((cl) => (
                  <option key={cl.id} value={`client:${cl.id}`}>{cl.name}</option>
                ))}
              </optgroup>
            </select>
          </label>
          <button type="button" onClick={apply} className="btn btn-primary col-span-2 md:col-span-1">{t("Apply Filters")}</button>
        </div>
        {formError && <p role="alert" className="mt-3 text-sm font-medium" style={{ color: "var(--bad-text)" }}>{t(formError)}</p>}
      </div>

      <QueryState query={query} loading="Loading your reports..." failed="Could not load the data:">
        {report && (
          <>
            <p className="mb-2 break-words text-sm" style={muted}>
              {shortYmd(report.range.from, locale)} – {shortYmd(report.range.to, locale)} · {t(filterLabel(clients, applied.filter))}
            </p>

            <dl data-tour="reports-cards" className="mb-9 grid divide-y divide-[color:var(--rule)] border-y lg:grid-cols-4 lg:divide-x lg:divide-y-0" style={{ borderColor: "var(--rule)" }}>
              {stats.map((stat) => (
                <div key={stat.label} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] content-start items-center gap-x-4 py-3 lg:grid-cols-1 lg:px-4 lg:py-4 lg:first:pl-0 lg:last:pr-0">
                  <dt className="text-sm" style={muted}>{t(stat.label)}</dt>
                  <dd className="fig col-start-2 row-span-2 row-start-1 text-right text-xl font-bold lg:col-start-1 lg:row-span-1 lg:row-start-2 lg:text-left xl:text-2xl">{stat.value}</dd>
                  <dd className="text-[0.8125rem] font-medium">{stat.note}</dd>
                </div>
              ))}
            </dl>

            <div className="mb-10 grid gap-x-12 gap-y-10 xl:grid-cols-[minmax(0,1fr)_16rem]">
              <section data-tour="reports-chart" className="min-w-0">
                <SectionTitle>{t("Credit activity & payments")}</SectionTitle>
                <p className="mb-4 mt-2 text-[0.8125rem]" style={muted}>{t("Credit issued, payments received and overdue balances in the period.")}</p>
                {hasChartData ? (
                  <>
                    <div aria-hidden="true" className="h-72 w-full lg:h-96">
                      <ResponsiveContainer>
                        <BarChart accessibilityLayer={false} data={report.chart} margin={{ top: 5, right: 0, left: 0, bottom: 0 }}>
                          <defs>
                            <pattern id="report-overdue" patternUnits="userSpaceOnUse" width="6" height="6" patternTransform="rotate(45)">
                              <rect width="6" height="6" fill="var(--bad-bg)" />
                              <rect width="3.5" height="6" fill="var(--accent-text)" />
                            </pattern>
                          </defs>
                          <CartesianGrid vertical={false} stroke="var(--rule)" />
                          <XAxis dataKey="label" tick={axisTick} tickLine={false} stroke="var(--field-border)" />
                          <YAxis tick={axisTick} tickLine={false} axisLine={false} width={48} />
                          <Tooltip formatter={(v) => money(v)} cursor={{ fill: "var(--surface-alt)" }} contentStyle={{ backgroundColor: "var(--white)", border: "1px solid var(--border-cream)", borderRadius: 8, color: "var(--text)" }} />
                          <Legend wrapperStyle={{ fontSize: 13 }} formatter={(name) => <span style={muted}>{name}</span>} />
                          <Bar dataKey="issued" name={t("Credit issued")} fill="var(--text)" />
                          <Bar dataKey="received" name={t("Payments received")} fill="var(--yellow)" stroke="var(--warn-text)" />
                          <Bar dataKey="overdue" name={t("Overdue")} fill={OVERDUE_FILL} stroke="var(--accent-text)" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    {/* Los mismos datos en texto para quien usa lector de pantalla */}
                    <div className="sr-only">
                      <table>
                        <caption>{t("Credit activity & payments")}</caption>
                        <thead>
                          <tr>{["Date", "Credit issued", "Payments received", "Overdue"].map((h) => <th key={h} scope="col">{t(h)}</th>)}</tr>
                        </thead>
                        <tbody>
                          {report.chart.map((b) => (
                            <tr key={b.label}><th scope="row">{b.label}</th><td>{money(b.issued)}</td><td>{money(b.received)}</td><td>{money(b.overdue)}</td></tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <p className="py-12 text-sm" style={muted}>{t("No activity in this period.")}</p>
                )}
              </section>

              <section data-tour="reports-status" className="min-w-0">
                <SectionTitle>{t("Credit status")}</SectionTitle>
                <p className="mt-2 text-[0.8125rem]" style={muted}>{t("What happened to the credit issued in the period (")}{money(report.issued)}).</p>
                {report.issued > 0 ? (
                  <ul className="ruled">
                    {report.breakdown.map((b) => (
                      <li key={b.key} className="py-3">
                        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                          <span className="font-semibold">{t(b.key)}</span>
                          <span className="fig ml-auto" style={muted}>{b.pct}% · {money(b.amount)}</span>
                        </div>
                        <div aria-hidden="true" className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border-cream)" }}>
                          <div className="h-full" style={{ width: `${b.pct}%`, backgroundColor: BREAKDOWN_COLORS[b.key] }} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="py-8 text-sm" style={muted}>{t("No credit issued in this period.")}</p>
                )}
              </section>
            </div>

            <section data-tour="reports-table">
              <SectionTitle>{t("Transactions")}</SectionTitle>
              {table.total === 0 ? (
                <p className="py-8 text-sm" style={muted}>{t("No transactions in this period.")}</p>
              ) : (
                <>
                  <ul className={IS_NATIVE ? "ruled" : "ruled md:hidden"}>
                    {table.items.map((item) => (
                      <li key={item.id} className="py-3">
                        <div className="flex items-baseline justify-between gap-3">
                          <p className="min-w-0 truncate text-[0.9375rem] font-semibold">{item.name}</p>
                          <Amount item={item} />
                        </div>
                        <div className="mt-0.5 flex items-start justify-between gap-3">
                          <p className="min-w-0 text-[0.8125rem] [overflow-wrap:anywhere]" style={muted}>{shortYmd(item.date, locale)} · {describeEntry(item, t)}</p>
                          <StatusBadge status={item.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  {!IS_NATIVE && (
                    <div className="hidden md:block">
                      <table className="w-full text-left text-sm">
                        <thead>
                          <tr className="border-b text-xs" style={{ ...muted, borderColor: "var(--rule)" }}>
                            {["Customer", "Description", "Date", "Status"].map((h) => <th key={h} scope="col" className="py-2 pr-4 font-semibold">{t(h)}</th>)}
                            <th scope="col" className="py-2 text-right font-semibold">{t("Amount")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[color:var(--rule)]">
                          {table.items.map((item) => (
                            <tr key={item.id}>
                              <td className="py-3 pr-4 font-semibold [overflow-wrap:anywhere]">{item.name}</td>
                              <td className="py-3 pr-4 [overflow-wrap:anywhere]" style={muted}>{describeEntry(item, t)}</td>
                              <td className="fig py-3 pr-4" style={muted}>{shortYmd(item.date, locale)}</td>
                              <td className="py-3 pr-4"><StatusBadge status={item.status} /></td>
                              <td className="py-3 text-right"><Amount item={item} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
                    <p className="text-[0.8125rem]" style={muted}>
                      {t("Showing")} {table.from}–{table.to} {t("of")} {table.total}
                    </p>
                    {table.pages > 1 && (
                      <div className="flex items-center gap-0.5">
                        <button type="button" aria-label={t("Previous page")} onClick={() => setPage(table.page - 1)} disabled={table.page === 1} className="btn btn-plain w-11 !px-0">
                          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                        </button>
                        {pageWindow(table.page, table.pages).map((n) => (
                          <button type="button" key={n} onClick={() => setPage(n)} aria-current={n === table.page ? "page" : undefined}
                            className={`btn w-11 !px-0 ${n === table.page ? "btn-primary" : "btn-plain"}`}>
                            {n}
                          </button>
                        ))}
                        <button type="button" aria-label={t("Next page")} onClick={() => setPage(table.page + 1)} disabled={table.page === table.pages} className="btn btn-plain w-11 !px-0">
                          <ChevronRight className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
          </>
        )}
      </QueryState>
    </>
  );
}

function SectionTitle({ children }) {
  return <h2 className="border-b pb-2 font-heading text-lg font-semibold" style={{ borderColor: "var(--text)" }}>{children}</h2>;
}

function Amount({ item }) {
  const paid = item.kind === "pago";
  return (
    <span className="fig text-[0.9375rem] font-semibold" style={{ color: paid ? "var(--ok-text)" : "var(--text)" }}>
      {paid ? "− " : ""}{money(item.amount)}
    </span>
  );
}
