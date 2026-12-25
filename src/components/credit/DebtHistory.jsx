import { useMemo, useState } from "react";
import { Banknote, ShoppingCart } from "lucide-react";
import { annotateEntries, describeEntry, money, shortDate, shortYmd } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import FixHelp from "@/components/credit/FixHelp";
import StatusBadge from "@/components/shared/StatusBadge";
import SyncBadge from "@/native/SyncBadge";
import { cardStyle, muted } from "@/components/shared/styles";

const SHORT = 8;

// Movimientos de un cliente, del más nuevo al más viejo, en renglones: solo se leen.
// El que se acaba de anotar entra marcado en amarillo, para ver dónde quedó.
export default function DebtHistory({ client, entries }) {
  const { t, locale } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const history = useMemo(() => annotateEntries(entries.filter((e) => e.client_id === client.id)), [entries, client.id]);
  const [before] = useState(() => new Set(history.map((row) => row.id)));
  const visible = showAll ? history : history.slice(0, SHORT);

  return (
    <section data-tour="credit-history" className="min-w-0 rounded-[28px] p-5 sm:p-7" style={{ ...cardStyle, gridArea: "history" }}>
      <h2 className="mb-1 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Debt History")}</h2>
      {history.length === 0 ? (
        <p className="py-4 text-sm" style={muted}>{t("No movements yet for")} {client.name}.</p>
      ) : (
        <ul className="fiao-ruled">
          {visible.map((row) => {
            const paid = row.kind === "pago";
            const Icon = paid ? Banknote : ShoppingCart;
            const tone = paid ? "ok" : "warn";
            return (
              <li key={row.id} className={`flex items-start gap-3 py-3 ${before.has(row.id) ? "" : "fiao-entry-in"}`}>
                <span className="mt-0.5 flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold" style={{ color: "var(--text)", overflowWrap: "anywhere" }}>{describeEntry(row, t)}</p>
                  <p className="text-xs" style={muted}>
                    {shortDate(row.created_at, locale)}
                    {!paid && row.due_date && row.status !== "Paid" && ` · ${t("Due")} ${shortYmd(row.due_date, locale)}`}
                  </p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  <span className="fiao-num whitespace-nowrap text-sm font-bold" style={{ color: paid ? "var(--ok-text)" : "var(--text)" }}>{paid ? "− " : ""}{money(row.amount)}</span>
                  {/* Un abono siempre está pagado: decirlo no aporta */}
                  {!paid && <StatusBadge status={row.status} />}
                  <SyncBadge status={row._sync} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {history.length > SHORT && (
        <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll} className="mt-2 min-h-11 text-sm font-semibold" style={{ color: "var(--accent-text)" }}>
          {showAll ? t("Show less") : t("View Full History ({count})", { count: history.length })}
        </button>
      )}
      {history.length > 0 && <FixHelp />}
    </section>
  );
}
