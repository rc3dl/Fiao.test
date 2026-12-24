import { ChevronRight, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import Avatar from "@/components/shared/Avatar";
import { muted } from "@/components/shared/styles";
import { money, pendingFor } from "@/lib/credit";
import SyncBadge from "@/native/SyncBadge";

// Cada cliente es una tarjeta: tocarla abre su cuenta (deuda, historial y formularios). Editar va aparte.
// El enlace cubre la tarjeta entera (after:inset-0) y el lápiz queda por encima.
export default function ClientList({ clients, onEdit }) {
  const { t } = useLanguage();
  return (
    <ul data-tour="clients-table" className="space-y-2.5">
      {clients.map((c) => (
        <li key={c.id} className="fiao-client fiao-link flex items-center gap-3">
          <Avatar name={c.name} className="h-11 w-11 text-sm" />
          <div className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
            <div className="min-w-0 sm:flex-1">
              <Link to={`/credit?client=${c.id}`} className="line-clamp-2 break-words text-[0.9375rem] font-bold leading-snug after:absolute after:inset-0 after:rounded-[18px]" style={{ color: "var(--text)" }}>{c.name}</Link>
              <p className="truncate text-xs" style={muted}>{c.phone || t("No phone")}</p>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 sm:mt-0 sm:w-56 sm:flex-shrink-0 sm:flex-col sm:items-end">
              {c.balance > 0 ? <span className="fiao-num text-lg font-extrabold leading-tight" style={{ color: "var(--text)" }}>{money(c.balance)}</span> : <span className="text-sm" style={muted}>{t("No debt")}</span>}
              {c.balance > 0 && <span className="text-xs font-medium" style={{ color: c.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>{pendingFor(c, t)}</span>}
              <SyncBadge status={c._sync} />
            </div>
          </div>
          <button type="button" onClick={() => onEdit(c)} aria-label={`${t("Edit")} ${c.name}`} className="relative z-10 -mr-1 flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full" style={{ color: "var(--text-muted)" }}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
          </button>
          <ChevronRight className="hidden h-4 w-4 flex-shrink-0 sm:block" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
        </li>
      ))}
    </ul>
  );
}
