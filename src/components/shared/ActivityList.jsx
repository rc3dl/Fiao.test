import { Banknote, ShoppingCart } from "lucide-react";
import { innerCardStyle, muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, relativeDay } from "@/lib/credit";

// Últimos movimientos: quién, qué y cuánto, cada dato siempre en el mismo sitio.
export default function ActivityList({ entries, names, today, limit = 5 }) {
  const { t, locale } = useLanguage();
  if (entries.length === 0) return <p className="text-sm" style={muted}>{t("No activity yet.")}</p>;
  return (
    <ul className="space-y-2">
      {entries.slice(0, limit).map((a) => {
        const paid = a.kind === "pago";
        const Icon = paid ? Banknote : ShoppingCart;
        const tone = paid ? "ok" : "warn";
        return (
          <li key={a.id} className="flex min-h-[3.75rem] items-center gap-3 rounded-xl px-3 py-2" style={innerCardStyle}>
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}>
              <Icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold" style={{ color: "var(--text)" }}>{names[a.client_id] || t("Client")}</span>
              <span className="block text-xs" style={muted}>{paid ? t("Paid") : t("New debt")} · {t(relativeDay(a.created_at, today, locale))}</span>
            </span>
            <span className="whitespace-nowrap text-sm font-bold" style={{ color: paid ? "var(--ok-text)" : "var(--text)" }}>{paid ? "− " : ""}{money(a.amount)}</span>
          </li>
        );
      })}
    </ul>
  );
}
