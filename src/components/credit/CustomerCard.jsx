import { useState } from "react";
import { AlertTriangle, ArrowLeftRight, MessageCircle, Pencil } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import { money, percentUsed } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { cardStyle, innerCardStyle, muted } from "@/components/shared/styles";

const small = "inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 text-sm font-semibold sm:px-4";

// La cuenta de un cliente: cuánto debe, cuánto le queda y qué se puede hacer con él.
export default function CustomerCard({ client, settled, limit, locked, onChange, onEdit, onRemind }) {
  const { t } = useLanguage();
  const used = percentUsed(client.balance, limit);
  // El sello se estampa si la cuenta se salda aquí; si ya estaba al día al abrirla, está quieto.
  const [owedBefore, setOwedBefore] = useState(false);
  if (client.balance > 0 && !owedBefore) setOwedBefore(true);
  const room = Math.max(0, limit - client.balance);
  const [roomBefore, roomAfter] = t("Room left: {room} of {limit}", { room: "|", limit: money(limit) }).split("|"); // el importe va en negrita
  return (
    <section data-tour="credit-card" className="fiao-stitch min-w-0 rounded-[28px] px-6 py-5 sm:px-9 sm:py-8" style={{ ...cardStyle, gridArea: "account" }}>
      <div className="relative z-10 flex items-center gap-3">
        <Avatar name={client.name} className="h-11 w-11 text-sm" />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 break-words text-lg font-bold leading-snug sm:text-xl" style={{ color: "var(--text)" }}>{client.name}</h2>
          {client.phone && <p className="text-xs" style={muted}>{client.phone}</p>}
        </div>
        <button type="button" data-tour="credit-change" onClick={onChange} disabled={locked} className={`${small} flex-shrink-0 disabled:opacity-60`} style={innerCardStyle}>
          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" style={{ color: "var(--accent-text)" }} />
          <span className="sr-only sm:not-sr-only" style={{ color: "var(--text)" }}>{t("Change customer")}</span>
        </button>
      </div>

      <p className="mt-6 text-sm font-semibold" style={muted}>{t("Current Debt")}</p>
      <p className="fiao-num mt-2 break-words text-[2.6rem] font-extrabold leading-tight tracking-tight sm:text-5xl" style={{ color: "var(--text)" }}>
        <span className={client.balance > 0 ? "fiao-marker" : undefined}>{money(client.balance)}</span>
      </p>
      {settled && <p className="mt-3"><span className={`fiao-stamp ${owedBefore ? "fiao-stamp-in" : ""}`}>{t("On Time")}</span></p>}
      {client.overdue > 0 && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>
          <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" /> {money(client.overdue)} {t("is overdue.")}
        </p>
      )}

      <div className="mt-6 h-2.5 overflow-hidden rounded-full" style={{ backgroundColor: "var(--border-cream)" }} aria-hidden="true">
        <div className="h-full rounded-full transition-[width] duration-300 ease-out" style={{ width: `${used}%`, backgroundColor: "var(--accent-text)" }} />
      </div>
      <p className="fiao-num mt-2 text-sm" style={muted}>
        {roomBefore}<b style={{ color: "var(--text)" }}>{money(room)}</b>{roomAfter}
      </p>

      <div className="relative z-10 mt-5 flex flex-wrap gap-2">
        {client.balance > 0 && (
          <button type="button" onClick={onRemind} className={small} style={{ backgroundColor: "var(--btn-solid)", color: "#FFFFFF" }}>
            <MessageCircle className="h-4 w-4" aria-hidden="true" /> {t("Remind by WhatsApp")}
          </button>
        )}
        <button type="button" onClick={onEdit} className={small} style={{ ...innerCardStyle, color: "var(--text)" }}>
          <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> {t("Edit")}
        </button>
      </div>
    </section>
  );
}
