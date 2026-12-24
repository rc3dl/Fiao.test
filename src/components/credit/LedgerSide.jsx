import { useMemo } from "react";
import { AlertTriangle, Banknote, TrendingUp, Users } from "lucide-react";
import { money, relativeDay, summarize, todayPanama } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { cardStyle, innerCardStyle, muted } from "@/components/shared/styles";

// Columna lateral: últimos movimientos de todo el negocio y resumen de la deuda.
export default function LedgerSide({ clients, entries, names }) {
  const { t, locale } = useLanguage();
  const today = todayPanama();
  const overview = useMemo(() => summarize(clients, entries, today), [clients, entries, today]);
  const stats = [
    { label: "Outstanding Debt", value: money(overview.outstanding), icon: TrendingUp, color: "var(--accent-text)" },
    { label: "Payments Today", value: money(overview.paymentsToday), icon: Banknote, color: "var(--ok-text)" },
    { label: "Customers with Debt", value: overview.customersWithDebt, icon: Users, color: "var(--text)" },
    { label: "Overdue", value: overview.overdueCustomers, icon: AlertTriangle, color: "var(--accent-text)" },
  ];

  return (
    <div data-tour="credit-side" className="min-w-0 space-y-5">
      <div className="rounded-2xl p-5" style={cardStyle}>
        <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("Recent Activity")}</h2>
        {entries.length === 0 ? (
          <p className="text-sm" style={muted}>{t("No activity yet.")}</p>
        ) : (
          <ul className="space-y-2">
            {entries.slice(0, 6).map((a) => (
              <li key={a.id} className="p-3 rounded-xl" style={innerCardStyle}>
                <p className="text-sm font-medium break-words" style={{ color: "var(--text)" }}>
                  {names[a.client_id] || t("Client")}, {a.kind === "pago" ? t("Paid") : t("New debt")} {money(a.amount)}
                </p>
                <p className="text-xs mt-0.5" style={muted}>{t(relativeDay(a.created_at, today, locale))}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="rounded-2xl p-5" style={cardStyle}>
        <h2 className="font-bold text-lg mb-4" style={{ color: "var(--text)" }}>{t("Debt Overview")}</h2>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-xl p-3" style={innerCardStyle}>
              <s.icon className="w-4 h-4 mb-1.5" style={{ color: s.color }} aria-hidden="true" />
              <p className="font-bold text-base break-words" style={{ color: "var(--text)" }}>{s.value}</p>
              <p className="text-[11px]" style={muted}>{t(s.label)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
