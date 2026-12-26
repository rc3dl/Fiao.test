import { useMemo, useState } from "react";
import NewClient from "@/components/clients/NewClient";
import Avatar from "@/components/shared/Avatar";
import OwedSince from "@/components/shared/OwedSince";
import SearchField from "@/components/shared/SearchField";
import { cardStyle, innerCardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { matchesClient, money, rankDebtors } from "@/lib/credit";

// Primero se dice de quién es la cuenta. Los que deben van delante; para un pago, solo ellos.
// asked: "fiado" o "pago" si se llegó con esa acción; vacío si solo se abrió la libreta.
// compact: dentro de otra tarjeta (la venta), con menos nombres a la vista.
/** @param {{ clients: any[], asked: string, onPick: (id: string) => void, compact?: boolean }} props */
export default function ClientPicker({ clients, asked, onPick, compact = false }) {
  const { t } = useLanguage();
  const paying = asked === "pago";
  const [search, setSearch] = useState("");
  const all = useMemo(() => {
    const debtors = rankDebtors(clients);
    return paying ? debtors : [...debtors, ...clients.filter((c) => !(c.balance > 0))];
  }, [clients, paying]);
  const first = compact ? 3 : 12;
  const matches = all.filter((c) => matchesClient(c, search));
  const title = paying ? t("Who is paying?") : asked ? t("Who is taking it?") : t("Whose account?");

  return (
    <section data-tour={compact ? undefined : "credit-customer"} className={compact ? "" : "rounded-[28px] p-5 sm:p-7"} style={compact ? undefined : cardStyle}>
      <div className={compact ? "mb-3 space-y-2.5" : "mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"}>
        <h2 className={compact ? "text-base font-bold" : "text-xl font-bold sm:text-2xl"} style={{ color: "var(--text)" }}>{title}</h2>
        {all.length > 0 && <SearchField className={compact ? "w-full" : "w-full sm:max-w-xs"} value={search} onChange={setSearch} label={t("Search client by name or phone...")} />}
      </div>
      {matches.length === 0 && <p role="status" className="py-6 text-center text-sm" style={muted}>{all.length === 0 ? t("Nobody owes you right now.") : t("No clients match your search or filter.")}</p>}
      <ul className={compact ? "grid gap-2" : "grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3"}>
        {matches.slice(0, search ? (compact ? 8 : 60) : first).map((c) => (
          <li key={c.id} className="min-w-0">
            <button type="button" data-tour={compact ? "sale-pick" : "credit-pick"} onClick={() => onPick(c.id)} className="fiao-link flex min-h-16 w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left" style={innerCardStyle}>
              <Avatar name={c.name} className="h-10 w-10 text-xs" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 break-words text-sm font-semibold leading-snug" style={{ color: "var(--text)" }}>{c.name}</span>
                {c.balance > 0 ? <OwedSince client={c} className="truncate" /> : <span className="block truncate text-xs" style={muted}>{t("No debt")}</span>}
              </span>
              {c.balance > 0 && <span className="fiao-num whitespace-nowrap text-sm font-bold" style={{ color: "var(--text)" }}>{money(c.balance)}</span>}
            </button>
          </li>
        ))}
      </ul>
      {!search && matches.length > first && <p className="mt-4 text-sm" style={muted}>{t("and {count} more: search by name.", { count: matches.length - first })}</p>}
      {!paying && <NewClient clients={clients} search={search} onPick={onPick} className="mt-4" style={matches.length === 0 ? yellowButton : { ...innerCardStyle, color: "var(--text)" }} />}
    </section>
  );
}
