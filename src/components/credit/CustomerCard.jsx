import { money, percentUsed, roomLeft } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { muted } from "@/components/shared/styles";

// Cuenta del cliente elegido: cuánto debe, su límite y cuánto se le puede fiar todavía.
export default function CustomerCard({ client, limit }) {
  const { t } = useLanguage();
  const used = percentUsed(client.balance, limit);
  const alert = client.overdue > 0 || used >= 100;
  return (
    <div data-tour="credit-card" className="min-w-0 md:border-l md:pl-10" style={{ borderColor: "var(--rule)" }}>
      <h2 className="break-words text-base font-semibold">{client.name} <span className="font-normal" style={muted}>{t("owes")}</span></h2>
      <p className="fig mt-0.5 text-[2.5rem] font-bold leading-tight tracking-tight">
        <span className="marker">{money(client.balance)}</span>
      </p>
      {client.overdue > 0 && (
        <p className="mt-1.5 text-sm font-semibold" style={{ color: "var(--bad-text)" }}>{money(client.overdue)} {t("is overdue.")}</p>
      )}
      <div aria-hidden="true" className="mt-4 h-2 max-w-md overflow-hidden rounded-full" style={{ backgroundColor: "var(--border-cream)" }}>
        <div className="h-full" style={{ width: `${used}%`, backgroundColor: alert ? "var(--accent-text)" : "var(--text)" }} />
      </div>
      <dl className="mt-2 flex max-w-md flex-wrap justify-between gap-x-6 gap-y-1 text-sm" style={muted}>
        <div className="flex gap-1.5"><dt>{t("Limit:")}</dt><dd className="fig">{money(limit)}</dd></div>
        <div className="flex gap-1.5"><dt>{t("Room left:")}</dt><dd className="fig">{money(roomLeft(client.balance, limit))}</dd></div>
      </dl>
    </div>
  );
}
