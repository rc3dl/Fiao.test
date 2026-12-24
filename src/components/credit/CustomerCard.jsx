import { money, percentUsed } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { cardStyle, innerCardStyle, muted } from "@/components/shared/styles";

// Resumen del cliente elegido: cuánto debe, su límite y cuánto lleva usado.
export default function CustomerCard({ client, limit }) {
  const { t } = useLanguage();
  const used = percentUsed(client.balance, limit);
  return (
    <div data-tour="credit-card" className="rounded-2xl p-5" style={cardStyle}>
      <h2 className="font-bold text-xl mb-4 break-words" style={{ color: "var(--text)" }}>{client.name}</h2>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="min-w-0 rounded-xl p-3" style={innerCardStyle}>
          <p className="text-xs" style={muted}>{t("Current Debt")}</p>
          <p className="font-bold text-lg break-words" style={{ color: client.balance > 0 ? "var(--accent-text)" : "var(--text)" }}>{money(client.balance)}</p>
        </div>
        <div className="min-w-0 rounded-xl p-3" style={innerCardStyle}>
          <p className="text-xs" style={muted}>{t("Credit Limit")}</p>
          <p className="font-bold text-lg break-words" style={{ color: "var(--text)" }}>{money(limit)}</p>
        </div>
      </div>
      <div className="mb-1.5 flex justify-between text-xs" style={muted}>
        <span>{used}{t("% used")}</span>
        <span>{t("Limit:")} {money(limit)}</span>
      </div>
      <div className="h-2.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--border-cream)" }} aria-hidden="true">
        <div className="h-full rounded-full" style={{ width: `${used}%`, backgroundColor: "#B91C1C" }} />
      </div>
      {client.overdue > 0 && (
        <p className="text-xs font-semibold mt-3" style={{ color: "var(--bad-text)" }}>
          {money(client.overdue)} {t("is overdue.")}
        </p>
      )}
    </div>
  );
}
