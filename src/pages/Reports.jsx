import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Chip from "@/components/shared/Chip";
import FirstTip from "@/tour/FirstTip";
import PageHeading from "@/components/shared/PageHeading";
import SaveNotebook from "@/components/shared/SaveNotebook";
import QueryState from "@/components/shared/QueryState";
import StatusBadge from "@/components/shared/StatusBadge";
import DebtBar from "@/components/shared/DebtBar";
import { FileText, FileSpreadsheet, ChevronLeft, ChevronRight } from "lucide-react";
import { fetchLedger } from "@/api/creditApi";
import { syncState } from "@/api/notebookApi";
import { describeEntry, money, todayPanama, shortYmd } from "@/lib/credit";
import { PRESETS, presetRange, buildReport, filterLabel, MISMATCH, oldestRead, paginate, pageWindow, reportTables } from "@/lib/reports";
import { exportExcel, exportPdf } from "@/lib/reportExport";
import { cardStyle as card, fieldStyle } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";
import { shareFile } from "@/native/bridge";

const BREAKDOWN_COLORS = { Paid: "#059669", Pending: "#F9D103", Overdue: "var(--accent-text)" };

// Texto del cambio porcentual con color: "good" cuando subir es bueno (cobros) y "bad" cuando subir es malo (deuda).
function Change({ change, suffix, upIsGood }) {
  const { t } = useLanguage();
  const { pct, label } = change;
  let color = "var(--text-muted)";
  if (pct === null) color = upIsGood ? "var(--ok-text)" : "var(--bad-text)";
  else if (pct > 0) color = upIsGood ? "var(--ok-text)" : "var(--bad-text)";
  else if (pct < 0) color = upIsGood ? "var(--bad-text)" : "var(--ok-text)";
  return (
    <p className="text-xs font-semibold mt-1" style={{ color }}>
      {t(label)}
      {label === "No change" ? "" : ` ${suffix}`}
    </p>
  );
}

export default function Reports() {
  const { t, language, locale } = useLanguage();
  const { user } = useAuth();
  const today = todayPanama();
  const initial = presetRange("month", today);
  const [applied, setApplied] = useState({ ...initial, filter: "all" });
  const [custom, setCustom] = useState(null); // fechas a mano que se están escribiendo: { from, to } o null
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

  // Los filtros se aplican al elegirlos. Con las fechas a mano, en cuanto las dos forman un período válido.
  const apply = (changes) => {
    setApplied({ ...applied, ...changes });
    setPage(1);
  };
  const choosePreset = (key) => {
    setFormError("");
    setCustom(null);
    apply(presetRange(key, today));
  };
  const changeDate = (changes) => {
    const range = { ...custom, ...changes };
    setCustom(range);
    if (!range.from || !range.to) return setFormError("Choose both dates.");
    if (range.from > range.to) return setFormError("The start date must be before the end date.");
    setFormError("");
    apply(range);
  };
  const activePreset = custom ? "" : PRESETS.find((p) => {
    const r = presetRange(p.key, today);
    return r.from === applied.from && r.to === applied.to;
  })?.key;

  const run = async (kind) => {
    setExportError("");
    setExporting(kind);
    try {
      // El archivo lleva lo mismo que se ve en pantalla. En Android puede venir de la copia del teléfono: dice de cuándo es.
      const phone = IS_NATIVE ? syncState(false) : null;
      const sync = { ...phone, readAt: oldestRead(phone?.readAt, query.dataUpdatedAt) };
      const chosen = applied.filter.startsWith("client:") ? report.distinct.get(applied.filter.slice(7)) : "";
      const tables = reportTables(report, { filterLabel: chosen || t(filterLabel(clients, applied.filter)), language, store: user?.store_name, sync });
      const name = language === "es"
        ? `fiao-informe-${applied.from}-a-${applied.to}`
        : language === "zh-Hans"
          ? `FIAO-经营报表-${applied.from}-至-${applied.to}`
          : language === "zh-Hant-TW"
            ? `FIAO-營運報表-${applied.from}-至-${applied.to}`
            : `fiao-report-${applied.from}-to-${applied.to}`;
      const save = IS_NATIVE ? shareFile : undefined; // el WebView de Android no descarga: se abre "Compartir"
      if (kind === "excel") await exportExcel(tables, `${name}.xlsx`, save);
      else await exportPdf(tables, `${name}.pdf`, save);
    } catch (e) {
      console.error("Report export failed:", e);
      setExportError(e.message === MISMATCH ? MISMATCH : "Could not create the file. Try again.");
    } finally {
      setExporting("");
    }
  };

  const c = report?.cards;
  const hasChartData = report?.chart.some((b) => b.issued || b.received || b.overdue);
  const canExport = !!report && !exporting;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          {/* Header */}
          <PageHeading title={t("Reports")} lead={`${shortYmd(applied.from, locale)} – ${shortYmd(applied.to, locale)} · ${t(filterLabel(clients, applied.filter))}`}>
            <div data-tour="reports-export" className="flex flex-shrink-0 flex-wrap gap-2">
              <button onClick={() => run("pdf")} disabled={!canExport}
                className="flex min-h-11 items-center gap-2 px-5 rounded-full text-sm font-bold disabled:opacity-60" style={{ backgroundColor: "var(--white)", color: "var(--text)" }}>
                <FileText className="w-4 h-4" /> {exporting === "pdf" ? t("Creating...") : t("Export PDF")}
              </button>
              <button onClick={() => run("excel")} disabled={!canExport}
                className="flex min-h-11 items-center gap-2 px-5 rounded-full text-sm font-bold disabled:opacity-60" style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}>
                <FileSpreadsheet className="w-4 h-4" /> {exporting === "excel" ? t("Creating...") : t("Export Excel")}
              </button>
            </div>
          </PageHeading>
          <FirstTip id="reports" className="mb-4" />

          {exportError && (
            <p role="alert" className="text-sm rounded-xl px-4 py-3 mb-4" style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>{t(exportError)}</p>
          )}

          {/* Filters */}
          <div data-tour="reports-filters" className="mb-5 rounded-[28px] p-4 sm:p-5" style={card}>
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0 [&>button]:shrink-0 [&>button]:whitespace-nowrap">
                {PRESETS.map((p) => (
                  <Chip key={p.key} active={activePreset === p.key} onClick={() => choosePreset(p.key)}>{t(p.label)}</Chip>
                ))}
                <Chip active={Boolean(custom)} onClick={() => setCustom({ from: applied.from, to: applied.to })}>{t("Other dates")}</Chip>
              </div>
              <select aria-label={t("Customers")} value={applied.filter} onChange={(e) => apply({ filter: e.target.value })} className="min-h-11 w-full rounded-full border px-4 text-base font-semibold sm:text-sm lg:w-56" style={fieldStyle}>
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
            </div>
            {custom && (
              <div className="mt-4 grid max-w-lg grid-cols-2 gap-3">
                {[["from", "From"], ["to", "To"]].map(([key, label]) => (
                  <label key={key} className="block min-w-0">
                    <span className="mb-1.5 block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>{t(label)}</span>
                    <input type="date" max={today} value={custom[key]} onChange={(e) => changeDate({ [key]: e.target.value })} className="min-h-11 w-full min-w-0 rounded-xl border px-3 text-base sm:text-sm" style={fieldStyle} />
                  </label>
                ))}
              </div>
            )}
            {formError && <p role="alert" className="mt-3 text-sm" style={{ color: "var(--bad-text)" }}>{t(formError)}</p>}
          </div>

          <QueryState query={query} loading="Loading your reports..." failed="Could not load the data:" onRed>
            {report && (
            <>
              {/* Lo que te deben es de hoy; lo cobrado y lo fiado, del período elegido */}
              <div data-tour="reports-cards" className="mb-5 grid gap-5 lg:grid-cols-3">
                <section className="fiao-stitch min-w-0 rounded-[28px] px-6 py-6 sm:px-9 sm:py-8 lg:col-span-2" style={card}>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>{t("They owe you today")}</h2>
                  <p className="fiao-num mt-2 break-words text-[2.4rem] font-extrabold leading-tight tracking-tight sm:text-5xl" style={{ color: "var(--text)" }}>
                    <span className="fiao-marker">{money(c.activeCredit)}</span>
                  </p>
                  <Change change={c.activeCreditChange} suffix={t("since the start of the period")} upIsGood={false} />
                  {c.activeCredit > 0 && <div className="mt-6"><DebtBar total={c.activeCredit} overdue={c.overdueAmount} overdueCustomers={c.overdueCustomers} /></div>}
                </section>
                <section className="min-w-0 rounded-[28px] p-6" style={card}>
                  <h2 className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>{t("In this period")}</h2>
                  <dl className="fiao-ruled">
                    <div className="py-3">
                      <dt className="text-sm" style={{ color: "var(--text)" }}>{t("Collected")}</dt>
                      <dd>
                        <span className="fiao-num text-2xl font-extrabold tracking-tight" style={{ color: "var(--ok-text)" }}>{money(c.collected)}</span>
                        <Change change={c.collectedChange} suffix={t("vs previous period")} upIsGood />
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-3">
                      <dt className="text-sm" style={{ color: "var(--text)" }}>{t("Credit issued")}</dt>
                      <dd className="fiao-num font-bold" style={{ color: "var(--text)" }}>{money(report.issued)}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 pt-3">
                      <dt className="text-sm" style={{ color: "var(--text)" }}>{t("New customers")}</dt>
                      <dd className="fiao-num font-bold" style={{ color: "var(--text)" }}>{c.newCustomers} <span className="font-medium" style={{ color: "var(--text-muted)" }}>{t("of {total}", { total: c.customers })}</span></dd>
                    </div>
                  </dl>
                </section>
              </div>

              <div className="grid lg:grid-cols-3 gap-5 mb-5">
                {/* Chart */}
                <div data-tour="reports-chart" className="min-w-0 rounded-[28px] p-5 sm:p-6 lg:col-span-2" style={card}>
                  <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("Credit activity & payments")}</h2>
                  {hasChartData ? (
                    <>
                    <div aria-hidden="true" style={{ width: "100%", height: 280 }}>
                      <ResponsiveContainer>
                        <BarChart accessibilityLayer={false} data={report.chart} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-cream)" />
                          <XAxis dataKey="label" tick={{ fill: "var(--text-muted)", fontSize: 11 }} />
                          <YAxis tick={{ fill: "var(--text-muted)", fontSize: 11 }} width={48} />
                          <Tooltip formatter={(v) => money(v)} contentStyle={{ backgroundColor: "var(--white)", border: "1px solid var(--border-cream)", borderRadius: 12, color: "var(--text)" }} />
                          <Legend wrapperStyle={{ fontSize: 12 }} formatter={(name) => <span style={{ color: "var(--text-muted)" }}>{name}</span>} />
                          <Bar dataKey="issued" name={t("Credit issued")} fill="#B91C1C" stroke="var(--bad-text)" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="received" name={t("Payments received")} fill="#059669" stroke="var(--ok-text)" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="overdue" name={t("Overdue")} fill="#FCA5A5" stroke="var(--bad-text)" radius={[4, 4, 0, 0]} />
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
                    <p className="py-16 text-center text-sm" style={{ color: "var(--text-muted)" }}>{t("No activity in this period.")}</p>
                  )}
                </div>

                {/* Breakdown */}
                <div data-tour="reports-status" className="min-w-0 rounded-[28px] p-5 sm:p-6" style={card}>
                  <h2 className="font-bold text-lg" style={{ color: "var(--text)" }}>{t("Credit status")}</h2>
                  <p className="mb-5 text-sm" style={{ color: "var(--text-muted)" }}>{t("What happened to the {amount} issued in this period.", { amount: money(report.issued) })}</p>
                  {report.issued > 0 ? (
                    <>
                      <div aria-hidden="true" className="flex h-3.5 gap-[3px] overflow-hidden rounded-full">
                        {report.breakdown.filter((b) => b.amount > 0).map((b) => <span key={b.key} style={{ flex: `${b.amount} 0 6px`, backgroundColor: BREAKDOWN_COLORS[b.key] }} />)}
                      </div>
                      <dl className="fiao-ruled mt-3">
                        {report.breakdown.map((b) => (
                          <div key={b.key} className="flex items-baseline justify-between gap-3 py-3 text-sm">
                            <dt className="flex items-center gap-2 font-semibold" style={{ color: "var(--text)" }}>
                              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: BREAKDOWN_COLORS[b.key] }} />{t(b.key)}
                            </dt>
                            <dd className="fiao-num" style={{ color: "var(--text-muted)" }}><b style={{ color: "var(--text)" }}>{money(b.amount)}</b> · {b.pct}%</dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  ) : (
                    <p className="py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>{t("No credit issued in this period.")}</p>
                  )}
                </div>
              </div>

              {/* Transactions */}
              <div data-tour="reports-table" className="rounded-[28px] p-5 sm:p-6" style={card}>
                <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("Transactions")}</h2>
                {table.total === 0 ? (
                  <p className="py-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>{t("No transactions in this period.")}</p>
                ) : (
                  <>
                    <ul className={IS_NATIVE ? "fiao-ruled" : "fiao-ruled md:hidden"}>
                        {table.items.map((item) => (
                          <li key={item.id} className="flex items-center gap-3 py-3">
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold break-words" style={{ color: "var(--text)" }}>{item.name}</p>
                              <p className="text-xs break-words" style={{ color: "var(--text-muted)" }}>{describeEntry(item, t)}</p>
                              <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>{shortYmd(item.date, locale)}</p>
                            </div>
                            <div className="text-right flex flex-col items-end gap-1.5">
                              <span className="text-sm fiao-num font-extrabold whitespace-nowrap" style={{ color: item.kind === "pago" ? "var(--ok-text)" : "var(--text)" }}>
                                {item.kind === "pago" ? "− " : ""}{money(item.amount)}
                              </span>
                              {item.kind !== "pago" && <StatusBadge status={item.status} />}
                            </div>
                          </li>
                        ))}
                    </ul>
                    {!IS_NATIVE && (
                    <div className="hidden md:block">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-[0.8125rem] [&>th]:font-semibold" style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border-cream)" }}>
                            <th scope="col" className="pb-3 pr-3">{t("Customer")}</th>
                            <th scope="col" className="pb-3 pr-3">{t("Description")}</th>
                            <th scope="col" className="pb-3 pr-8 text-right">{t("Amount")}</th>
                            <th scope="col" className="pb-3 pr-3">{t("Date")}</th>
                            <th scope="col" className="pb-3">{t("Status")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {table.items.map((item) => (
                            <tr key={item.id} style={{ borderBottom: "1px solid var(--border-cream)" }}>
                              <td className="py-3 pr-3 text-sm font-semibold" style={{ color: "var(--text)" }}>{item.name}</td>
                              <td className="py-3 pr-3 text-sm" style={{ color: "var(--text-muted)" }}>{describeEntry(item, t)}</td>
                              <td className="py-3 pr-8 text-right text-sm font-bold whitespace-nowrap" style={{ color: item.kind === "pago" ? "var(--ok-text)" : "var(--text)" }}>
                                {item.kind === "pago" ? "− " : ""}{money(item.amount)}
                              </td>
                              <td className="py-3 pr-3 text-sm whitespace-nowrap" style={{ color: "var(--text-muted)" }}>{shortYmd(item.date, locale)}</td>
                              <td className="py-3"><StatusBadge status={item.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                        {t("Showing {from}–{to} of {total}", { from: table.from, to: table.to, total: table.total })}
                      </p>
                      {table.pages > 1 && (
                        <div className="flex items-center gap-1.5">
                          <button aria-label={t("Previous page")} onClick={() => setPage(table.page - 1)} disabled={table.page === 1}
                            className="w-11 h-11 rounded-full flex items-center justify-center border disabled:opacity-40" style={fieldStyle}>
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          {pageWindow(table.page, table.pages).map((n) => (
                            <button key={n} onClick={() => setPage(n)} aria-current={n === table.page ? "page" : undefined}
                              className="w-11 h-11 rounded-full text-sm font-semibold"
                              style={{ backgroundColor: n === table.page ? "#B91C1C" : "var(--white)", color: n === table.page ? "#FFFFFF" : "var(--text)", border: "1px solid var(--border-cream)" }}>
                              {n}
                            </button>
                          ))}
                          <button aria-label={t("Next page")} onClick={() => setPage(table.page + 1)} disabled={table.page === table.pages}
                            className="w-11 h-11 rounded-full flex items-center justify-center border disabled:opacity-40" style={fieldStyle}>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </>
            )}
          </QueryState>
          <SaveNotebook className="mt-5" />
        </div>
      </main>

      <Footer />
    </div>
  );
}
