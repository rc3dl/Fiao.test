import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import StatusBadge from "@/components/shared/StatusBadge";
import { muted } from "@/components/shared/styles";
import { money } from "@/lib/credit";
import { IS_NATIVE } from "@/native/useIsNative";
import SyncBadge from "@/native/SyncBadge";

const purchases = (c, t) => `${c.purchases} ${t(c.purchases === 1 ? "purchase" : "purchases")}`;
const debtText = (c) => (c.balance > 0 ? money(c.balance) : "—");
const debtColor = (c) => (c.balance > 0 ? "var(--text)" : "var(--text-muted)");

// Atajo para anotar en la cuenta de ese cliente.
function WriteLink({ client }) {
  const { t } = useLanguage();
  return (
    <Link to={`/credit?client=${client.id}`} aria-label={t("Write down a credit or payment: {name}", { name: client.name })} className="btn btn-text flex-shrink-0">
      {t("Write down")}
    </Link>
  );
}

// Teléfono: dos líneas por cliente; si no cabe, se corta el nombre y nunca el importe.
function ClientRows({ clients, onOpen }) {
  const { t } = useLanguage();
  return (
    <ul className="ruled border-y" style={{ borderColor: "var(--rule)" }}>
      {clients.map((c) => (
        <li key={c.id} className="flex items-center gap-1">
          <button type="button" onClick={() => onOpen(c)} className="row-link min-w-0 flex-1 py-2.5 text-left">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 truncate text-[0.9375rem] font-semibold">{c.name}</span>
              <span className="fig text-base font-semibold" style={{ color: debtColor(c) }}>{debtText(c)}</span>
            </span>
            <span className="mt-1 flex items-center justify-between gap-3">
              <span className="min-w-0 truncate text-[0.8125rem]" style={muted}>{c.phone || t("No phone")} · {purchases(c, t)}</span>
              <span className="flex flex-shrink-0 items-center gap-1.5">
                <SyncBadge status={c._sync} />
                <StatusBadge status={c.status} />
              </span>
            </span>
          </button>
          <WriteLink client={c} />
        </li>
      ))}
    </ul>
  );
}

function ClientTable({ clients, onOpen }) {
  const { t } = useLanguage();
  const head = "py-2 pr-4 font-semibold";
  return (
    <table className="w-full border-collapse text-left">
      <thead>
        <tr className="border-b text-xs" style={{ ...muted, borderColor: "var(--text)" }}>
          <th scope="col" className={head}>{t("Customer")}</th>
          <th scope="col" className={head}>{t("Purchases")}</th>
          <th scope="col" className={head}>{t("Status")}</th>
          <th scope="col" className={`${head} text-right`}>{t("Debt")}</th>
          <th scope="col" className="py-2"><span className="sr-only">{t("Actions")}</span></th>
        </tr>
      </thead>
      <tbody>
        {clients.map((c) => (
          <tr key={c.id} className="row-link border-b" style={{ borderColor: "var(--rule)" }}>
            <td className="w-full py-2.5 pr-4">
              <p className="text-[0.9375rem] font-semibold" style={{ overflowWrap: "anywhere" }}>{c.name}</p>
              <p className="text-[0.8125rem]" style={muted}>{c.phone || t("No phone")}</p>
            </td>
            <td className="whitespace-nowrap pr-4 text-sm" style={muted}>{purchases(c, t)}</td>
            <td className="whitespace-nowrap pr-4">
              <span className="flex items-center gap-1.5"><StatusBadge status={c.status} /><SyncBadge status={c._sync} /></span>
            </td>
            <td className="fig pr-4 text-right text-[0.9375rem] font-semibold" style={{ color: debtColor(c) }}>{debtText(c)}</td>
            <td className="whitespace-nowrap text-right">
              <button type="button" onClick={() => onOpen(c)} aria-label={`${t("View detail")}: ${c.name}`} className="btn btn-text">
                {t("View detail")}
              </button>
              <WriteLink client={c} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// Renglones en el teléfono (app y web estrecha) y tabla cuando hay sitio. CSS muestra una sola de las dos.
export default function ClientList({ clients, onOpen }) {
  return (
    <div data-tour="clients-table">
      <div className={IS_NATIVE ? "" : "md:hidden"}>
        <ClientRows clients={clients} onOpen={onOpen} />
      </div>
      {!IS_NATIVE && (
        <div className="hidden md:block">
          <ClientTable clients={clients} onOpen={onOpen} />
        </div>
      )}
    </div>
  );
}
