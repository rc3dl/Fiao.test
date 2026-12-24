import { useLanguage } from "@/contexts/LanguageContext";
import Avatar from "@/components/shared/Avatar";
import StatusBadge from "@/components/shared/StatusBadge";
import { muted } from "@/components/shared/styles";
import { money } from "@/lib/credit";
import { IS_NATIVE } from "@/native/useIsNative";
import SyncBadge from "@/native/SyncBadge";

const purchases = (c, t) => `${c.purchases} ${t(c.purchases === 1 ? "purchase" : "purchases")}`;
const debt = (c) => ({
  text: c.balance > 0 ? money(c.balance) : "—",
  color: c.balance > 0 ? "var(--accent-text)" : "var(--text-muted)",
});

// Teléfono: cada cliente como una tarjeta que se toca entera.
function ClientCard({ client: c, onOpen }) {
  const { t } = useLanguage();
  return (
    <button type="button" onClick={onOpen} className="fiao-client fiao-link w-full text-left">
      <span className="flex items-center gap-3">
        <Avatar name={c.name} className="w-11 h-11 text-sm" />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold line-clamp-2 break-words" style={{ color: "var(--text)" }}>{c.name}</span>
          <span className="block text-xs truncate" style={muted}>{c.phone || t("No phone")}</span>
        </span>
        <span className="flex flex-col items-end gap-1">
          <StatusBadge status={c.status} />
          <SyncBadge status={c._sync} />
        </span>
      </span>
      <span className="flex items-end justify-between gap-3 mt-3 pt-3" style={{ borderTop: "1px dashed var(--border-cream)" }}>
        <span className="min-w-0">
          <span className="block text-xs" style={muted}>{t("Pending debt")}</span>
          <span className="block text-xl font-extrabold leading-tight break-words" style={{ color: debt(c).color, fontFamily: "Poppins" }}>{debt(c).text}</span>
        </span>
        <span className="text-xs whitespace-nowrap" style={muted}>
          {purchases(c, t)} <span aria-hidden="true" style={{ color: "var(--accent-text)" }}>→</span>
        </span>
      </span>
    </button>
  );
}

function ClientTable({ clients, onOpen }) {
  const { t } = useLanguage();
  const cell = "py-3 pr-4";
  const numbers = ["Purchases", "Pending debt"]; // las cifras, a la derecha: se comparan de un vistazo
  return (
    <table className="w-full">
      <thead>
        <tr className="text-left text-[0.8125rem]" style={{ ...muted, borderBottom: "1px solid var(--border-cream)" }}>
          {["Client", "Purchases", "Pending debt", "Status", "Actions"].map((title) => (
            <th key={title} scope="col" className={`whitespace-nowrap pb-3 font-semibold ${title === "Actions" ? "" : "pr-4"} ${numbers.includes(title) ? "text-right" : ""}`}>{title === "Actions" ? <span className="sr-only">{t(title)}</span> : t(title)}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {clients.map((c) => (
          <tr key={c.id} style={{ borderBottom: "1px solid var(--border-cream)" }}>
            <td className={cell}>
              <div className="flex items-center gap-2.5">
                <Avatar name={c.name} className="w-9 h-9 text-xs" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--text)", overflowWrap: "anywhere" }}>{c.name}</p>
                  <p className="text-xs" style={muted}>{c.phone || t("No phone")}</p>
                </div>
              </div>
            </td>
            <td className={`${cell} text-right text-sm`} style={muted}>{c.purchases}</td>
            <td className={`${cell} text-right text-sm font-bold whitespace-nowrap`} style={{ color: debt(c).color }}>{debt(c).text}</td>
            <td className={cell}><StatusBadge status={c.status} /></td>
            <td className="py-1">
              <button type="button" onClick={() => onOpen(c)} aria-label={`${t("View detail")}: ${c.name}`} className="min-h-11 text-sm font-semibold flex items-center gap-1 whitespace-nowrap" style={{ color: "var(--accent-text)" }}>
                {t("View detail")} <span aria-hidden="true">→</span>
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Tarjetas en el teléfono (app y web estrecha) y tabla cuando hay sitio. CSS muestra una sola de las dos.
export default function ClientList({ clients, onOpen }) {
  const cards = clients.map((c) => <ClientCard key={c.id} client={c} onOpen={() => onOpen(c)} />);
  return (
    <div data-tour="clients-table">
      <div className={IS_NATIVE ? "space-y-3" : "space-y-3 md:hidden"}>{cards}</div>
      {!IS_NATIVE && (
        <div className="hidden md:block">
          <ClientTable clients={clients} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}
