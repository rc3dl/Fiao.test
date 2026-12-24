import { AlertTriangle } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { money, percentUsed } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { cardStyle, muted } from "@/components/shared/styles";

// Resumen del cliente elegido: cuánto debe, cuánto le queda y cuánto lleva usado de su límite.
export default function CustomerCard({ client, limit }) {
  const { t } = useLanguage();
  const used = percentUsed(client.balance, limit);
  return (
    <div data-tour="credit-card" className="rounded-2xl p-5" style={cardStyle}>
      <div className="flex items-center gap-3">
        <Avatar name={client.name} className="w-11 h-11 text-sm" />
        <h2 className="min-w-0 break-words text-lg font-bold leading-snug" style={{ color: "var(--text)" }}>{client.name}</h2>
      </div>
      <p className="mt-5 text-sm" style={muted}>{t("Current Debt")}</p>
      <p className="mt-1.5 break-words text-[2rem] font-extrabold leading-tight tracking-tight" style={{ color: "var(--text)" }}>
        <span className={client.balance > 0 ? "fiao-marker" : undefined}>{money(client.balance)}</span>
      </p>
      {client.overdue > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" /> {money(client.overdue)} {t("is overdue.")}
        </p>
      )}
      <div className="mt-5 h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border-cream)" }} aria-hidden="true">
        <div className="h-full rounded-full" style={{ width: `${used}%`, backgroundColor: "#B91C1C" }} />
      </div>
      <dl className="mt-3 space-y-1 text-sm">
        {[[t("Credit Limit"), money(limit)], [t("Room left"), money(Math.max(0, limit - client.balance))]].map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt style={muted}>{label}</dt>
            <dd className="font-semibold" style={{ color: "var(--text)" }}>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-xs" style={muted}>{used}{t("% used")}</p>
    </div>
  );
}
