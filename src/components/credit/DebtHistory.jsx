import { useMemo, useState } from "react";
import { annotateEntries, describeEntry, money, shortDate, shortYmd } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import FixHelp from "@/components/credit/FixHelp";
import FirstTip from "@/tour/FirstTip";
import SyncBadge from "@/native/SyncBadge";
import { cardStyle, muted } from "@/components/shared/styles";

const SHORT = 8;

// Movimientos de un cliente, del más nuevo al más viejo, como en la libreta: la fecha al margen y lo anotado en su renglón.
// Un fiado ya pagado baja el tono y lo dice con la palabra: nunca se tacha, porque no está anulado.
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
        <p className="py-4 text-sm" style={muted}>{t("No movements yet for {name}.", { name: client.name })}</p>
      ) : (
        <ul className="fiao-ruled fiao-margin">
          {visible.map((row) => {
            const paid = row.kind === "pago";
            const done = !paid && row.status === "Paid";
            const [day, month] = shortDate(row.created_at, locale).split(/[\s-]+/);
            return (
              <li key={row.id} className={`flex items-start gap-3 py-3 ${before.has(row.id) ? "" : "fiao-entry-in"}`}>
                <p className="w-10 flex-shrink-0 pr-1 text-right text-xs font-semibold leading-tight" style={muted}>
                  <span className="fiao-num block text-sm">{day}</span> <span className="block lowercase">{month}</span>
                </p>
                <div className="min-w-0 flex-1 pl-1.5">
                  <p className="text-sm font-semibold" style={{ color: done ? "var(--text-muted)" : "var(--text)", overflowWrap: "anywhere" }}>{describeEntry(row, t)}</p>
                  <p className="text-xs" style={!paid && row.status === "Overdue" ? { color: "var(--bad-text)" } : muted}>{noteFor(row, t, locale)}</p>
                </div>
                <div className="flex flex-shrink-0 flex-col items-end gap-1">
                  <span className="fiao-num whitespace-nowrap text-sm font-bold" style={{ color: paid ? "var(--ok-text)" : done ? "var(--text-muted)" : "var(--text)" }}>{paid ? "− " : ""}{money(row.amount)}</span>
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
      {history.length > 0 && <FirstTip id="fix" page={false} className="mt-3" />}
      {history.length > 0 && <FixHelp />}
    </section>
  );
}

// En qué quedó cada movimiento, siempre con palabras.
function noteFor(row, t, locale) {
  if (row.kind === "pago") return t("Received");
  if (row.status === "Paid") return t("Paid");
  if (!row.due_date) return t("Pending");
  return t(row.status === "Overdue" ? "Was due on {date}" : "Due on {date}", { date: shortYmd(row.due_date, locale) });
}
