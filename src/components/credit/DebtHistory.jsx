import { useMemo, useState } from "react";
import { Banknote, ShoppingCart } from "lucide-react";
import { annotateEntries, describeEntry, money, shortDate, shortYmd } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import StatusBadge from "@/components/shared/StatusBadge";
import SyncBadge from "@/native/SyncBadge";
import { cardStyle, innerCardStyle, muted } from "@/components/shared/styles";

const SHORT = 8;

// Movimientos de un cliente, del más nuevo al más viejo.
export default function DebtHistory({ client, entries }) {
  const { t, locale } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const history = useMemo(() => annotateEntries(entries.filter((e) => e.client_id === client.id)), [entries, client.id]);
  const visible = showAll ? history : history.slice(0, SHORT);

  return (
    <div data-tour="credit-history" className="rounded-2xl p-5" style={cardStyle}>
      <h2 className="font-bold text-lg mb-1" style={{ color: "var(--text)" }}>{t("Debt History")}</h2>
      <p className="text-xs mb-4" style={muted}>{t("Track all purchases and payments.")}</p>
      {history.length === 0 ? (
        <p className="text-sm py-4 text-center" style={muted}>{t("No movements yet for")} {client.name}.</p>
      ) : (
        // tabIndex: con el teclado también se puede desplazar la lista
        <ul tabIndex={0} aria-label={t("Debt History")} className="space-y-2 max-h-72 overflow-y-auto pr-1 rounded-xl">
          {visible.map((row) => {
            const isPayment = row.kind === "pago";
            const Icon = isPayment ? Banknote : ShoppingCart;
            const tone = isPayment ? "ok" : "warn";
            return (
              <li
                key={row.id}
                className="grid grid-cols-[auto_auto_minmax(0,1fr)] sm:grid-cols-[auto_auto_minmax(0,1fr)_auto_auto_auto] items-center gap-x-3 gap-y-2 p-3 rounded-xl"
                style={innerCardStyle}
              >
                <span className="text-xs font-semibold whitespace-nowrap shrink-0" style={muted}>{shortDate(row.created_at, locale)}</span>
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `var(--${tone}-bg)` }}>
                  <Icon className="w-4 h-4" style={{ color: `var(--${tone}-text)` }} aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium whitespace-normal break-words" style={{ color: "var(--text)", overflowWrap: "anywhere" }}>
                    {describeEntry(row, t)}
                  </p>
                  {!isPayment && row.due_date && row.status !== "Paid" && (
                    <p className="text-[11px]" style={muted}>{t("Due")} {shortYmd(row.due_date, locale)}</p>
                  )}
                </div>
                <span className="text-sm font-bold whitespace-nowrap shrink-0" style={{ color: isPayment ? "var(--ok-text)" : "var(--text)" }}>
                  {isPayment ? "− " : ""}{money(row.amount)}
                </span>
                <div className="shrink-0"><SyncBadge status={row._sync} /></div>
                <StatusBadge status={row.status} />
              </li>
            );
          })}
        </ul>
      )}
      {history.length > SHORT && (
        <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="mt-3 min-h-11 text-sm font-semibold" style={{ color: "var(--accent-text)" }}>
          {showAll ? t("Show less") : t("View Full History ({count})", { count: history.length })}
        </button>
      )}
    </div>
  );
}
