import { useMemo, useState } from "react";
import { annotateEntries, describeEntry, money, shortDate, shortYmd, withRunningBalance } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import StatusBadge from "@/components/shared/StatusBadge";
import SyncBadge from "@/native/SyncBadge";
import { muted } from "@/components/shared/styles";

const SHORT = 8;
const COLUMNS = "sm:grid sm:grid-cols-[4.5rem_minmax(0,1fr)_7rem_7.5rem_7.5rem] sm:items-center sm:gap-x-4";

// Página del cliente en la libreta: sus movimientos, del más nuevo al más viejo, con el saldo después de cada uno.
export default function DebtHistory({ client, entries }) {
  const { t, locale } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const history = useMemo(() => withRunningBalance(annotateEntries(entries.filter((e) => e.client_id === client.id))), [entries, client.id]);
  const visible = showAll ? history : history.slice(0, SHORT);

  return (
    <section data-tour="credit-history">
      <h2 className="border-b pb-2 font-heading text-lg font-semibold" style={{ borderColor: "var(--text)" }}>{t("Debt History")}</h2>
      {history.length === 0 ? (
        <p className="py-5 text-sm" style={muted}>{t("No movements yet for")} {client.name}.</p>
      ) : (
        <>
          <div aria-hidden="true" className={`hidden border-b py-2 text-xs font-semibold ${COLUMNS}`} style={{ ...muted, borderColor: "var(--rule)" }}>
            <span>{t("Date")}</span><span>{t("Detail")}</span><span>{t("Status")}</span><span className="text-right">{t("Amount")}</span><span className="text-right">{t("Balance")}</span>
          </div>
          <ul aria-label={t("Debt History")} className="ruled">
            {visible.map((row) => {
              const isPayment = row.kind === "pago";
              return (
                <li key={row.id} className={`flex items-start justify-between gap-4 py-3 ${COLUMNS}`}>
                  <span className="fig hidden text-[0.8125rem] sm:block" style={muted}>{shortDate(row.created_at, locale)}</span>
                  <div className="min-w-0">
                    <p className="break-words text-[0.9375rem] font-medium" style={{ overflowWrap: "anywhere" }}>{describeEntry(row, t)}</p>
                    <p className="text-[0.8125rem]" style={muted}>
                      <span className="sm:hidden">{shortDate(row.created_at, locale)}</span>
                      {!isPayment && row.due_date && row.status !== "Paid" && <span className="max-sm:before:content-['_·_']">{t("Due")} {shortYmd(row.due_date, locale)}</span>}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:hidden">
                      {!isPayment && <StatusBadge status={row.status} />}<SyncBadge status={row._sync} />
                    </div>
                  </div>
                  <span className="hidden flex-wrap items-center gap-2 sm:flex">
                    {!isPayment && <StatusBadge status={row.status} />}<SyncBadge status={row._sync} />
                  </span>
                  <div className="flex-shrink-0 text-right sm:contents">
                    <p className="fig text-[0.9375rem] font-semibold sm:text-right" style={{ color: isPayment ? "var(--ok-text)" : "var(--text)" }}>
                      {isPayment ? "− " : ""}{money(row.amount)}
                    </p>
                    <p className="fig text-[0.8125rem] sm:text-right sm:text-[0.9375rem]" style={muted}>
                      <span className="sm:sr-only">{t("Balance")} </span>{money(row.running)}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      {history.length > SHORT && (
        <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="btn btn-text -ml-2 mt-2">
          {showAll ? t("Show less") : t("View Full History ({count})", { count: history.length })}
        </button>
      )}
    </section>
  );
}
