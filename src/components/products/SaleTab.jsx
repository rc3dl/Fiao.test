import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeftRight, Minus, Plus } from "lucide-react";
import { fetchLedger, LEDGER_KEYS } from "@/api/creditApi";
import { PRODUCT_KEYS, registerFiadoSale } from "@/api/productsApi";
import NewClient from "@/components/clients/NewClient";
import ClientPicker from "@/components/credit/ClientPicker";
import ProductImage from "@/components/products/ProductImage";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import { fieldStyle, innerCardStyle, labelClass, muted, redButton, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { addDays, balanceAfter, effectiveLimit, money, shortYmd, todayPanama } from "@/lib/credit";
import { cartLines, cartProblem, cartTotal, checkSale, formatQty, parseQty, stockLabel } from "@/lib/products";
import { useSelectedClient } from "@/lib/useSelectedClient";
import SyncBadge from "@/native/SyncBadge";
import { confirmHaptic } from "@/native/bridge";

const input = "w-full rounded-xl px-4 py-2.5 text-base sm:text-sm border";

// Pestaña "Register credit sale": elegir cliente y productos, y registrar todo en un solo paso.
// products = todo el inventario | visible = los que coinciden con la búsqueda
export default function SaleTab({ products, visible, draft, searchField }) {
  const query = useQuery({ queryKey: ["credit"], queryFn: fetchLedger });
  return (
    <QueryState query={query} loading="Loading..." failed="Could not load customers:">
      {query.data && <SaleForm products={products} visible={visible} draft={draft} searchField={searchField} {...query.data} />}
    </QueryState>
  );
}

function SaleForm({ products, visible, draft, searchField, clients, names, settings }) {
  const { t, locale } = useLanguage();
  const queryClient = useQueryClient();
  const { client, clientId, select, missing } = useSelectedClient(clients);
  const [message, setMessage] = useState(null);
  const { cart, due, note } = draft;
  const ticket = useRef(null);

  const today = todayPanama();
  const limit = client ? effectiveLimit(client, settings) : 0;
  const lines = useMemo(() => cartLines(cart, products), [cart, products]);
  const total = cartTotal(lines);

  const sale = useMutation({
    mutationKey: ["ledger-write"],
    // "shown" viaja con la venta: el mensaje describe lo que se envió, no lo que haya en pantalla al responder.
    mutationFn: (/** @type {{ shown: { amount: string, name: string }, request: any }} */ { request }) => registerFiadoSale(request),
    onSuccess: (result, { shown }) => {
      draft.reset();
      confirmHaptic();
      // Sin conexión la venta queda en la cola del teléfono: todavía no está confirmada en la nube.
      setMessage({
        type: "ok",
        text: result?.status === "queued"
          ? "Sale saved on this phone: {amount} for {name}. It will be confirmed when it syncs."
          : "Sale registered: {amount} added to {name}'s debt.",
        vars: shown,
      });
    },
    onError: (e) => setMessage({ type: "error", text: e.message }),
    onSettled: () => {
      [...LEDGER_KEYS, ...PRODUCT_KEYS].forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
  });

  const choose = (id) => {
    select(id);
    setMessage(null);
  };
  const setQty = (id, value) => {
    setMessage(null);
    draft.setQty(id, value);
  };
  const bump = (product, delta) => setQty(product.id, (before) => {
    const current = parseQty(before);
    const next = Math.max(0, (Number.isNaN(current) ? 0 : current) + delta);
    return next === 0 ? "" : formatQty(next);
  });

  const submit = (e) => {
    e.preventDefault();
    const problem =
      cartProblem(cart, products) ||
      checkSale({ lines, client, limit, autoBlock: settings.auto_block, t }) ||
      (due && due < today ? "The due date can't be in the past." : "");
    setMessage(problem ? { type: "error", text: problem } : null);
    if (problem) return;
    const request = {
      client_id: client.id,
      items: lines.map((l) => ({ product_id: l.product.id, quantity: l.qty })),
      due_date: due,
      note,
    };
    sale.mutate({
      shown: { amount: money(total), name: client.name },
      request: { ...request, request_id: draft.requestKey.for(request) },
    });
  };

  if (clients.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="font-bold mb-1" style={{ color: "var(--text)" }}>{t("You need a customer first")}</p>
        <p className="text-sm mb-4" style={muted}>{t("Register who you sell on credit to.")}</p>
        <NewClient clients={clients} onPick={choose} style={yellowButton} />
      </div>
    );
  }
  if (products.length === 0) {
    return (
      <div className="py-10 text-center">
        <p className="font-bold mb-1" style={{ color: "var(--text)" }}>{t("Your inventory is empty")}</p>
        <p className="text-sm" style={muted}>{t("Add products in the Inventory tab, then come back to register a sale.")}</p>
      </div>
    );
  }

  return (
    <div className="fiao-sale">
      <div id="sale-customer" className="min-w-0" style={{ gridArea: "who" }}>
        {client ? (
          <div className="rounded-2xl p-4" style={innerCardStyle}>
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 break-words font-bold" style={{ color: "var(--text)" }}>{client.name}</p>
              <button type="button" onClick={() => choose("")} disabled={sale.isPending} aria-label={t("Change customer")} className="-my-1 inline-flex min-h-11 flex-shrink-0 items-center gap-2 rounded-full px-3 text-sm font-bold disabled:opacity-60" style={{ color: "var(--accent-text)" }}>
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" /> {t("Change")}
              </button>
            </div>
            <p className="fiao-num mt-1 text-sm" style={muted}>
              {t("Owes now")} <b style={{ color: "var(--text)" }}>{money(client.balance)}</b> · {t("Room left")} <b style={{ color: "var(--text)" }}>{money(Math.max(0, limit - client.balance))}</b>
            </p>
          </div>
        ) : <ClientPicker clients={clients} asked="fiado" onPick={choose} compact />}
        {missing && <Note note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] || t("That customer") } }} />}
      </div>

      <div className="min-w-0 space-y-2" style={{ gridArea: "items" }}>
        {searchField}
        {visible.length === 0 && <p className="py-6 text-center text-sm" style={muted}>{t("No products match your search.")}</p>}
        {visible.map((p) => {
          const out = Number(p.stock) <= 0;
          const inCart = lines.some((l) => l.product.id === p.id);
          return (
            <div key={p.id} className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-3 p-3 rounded-2xl" style={innerCardStyle}>
              <div className="flex min-w-0 flex-1 basis-40 items-center gap-3">
                <div className="relative w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 flex items-center justify-center" style={{ backgroundColor: "var(--warn-bg)" }}>
                  <ProductImage key={p.image_url} product={p} small />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <p className="text-sm font-semibold line-clamp-2 break-words" style={{ color: "var(--text)" }}>{p.name}</p>
                    <SyncBadge status={p._sync} />
                  </div>
                  <p className="text-xs" style={{ color: out ? "var(--bad-text)" : "var(--text-muted)" }}>
                    {money(p.price)} · {out ? t("Out of stock") : t("{stock} left", { stock: stockLabel(p, t) })}
                  </p>
                </div>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5">
                <button type="button" aria-label={t("Remove one {name}", { name: p.name })} disabled={!inCart || sale.isPending} onClick={() => bump(p, -1)}
                  className="w-11 h-11 rounded-full flex items-center justify-center border disabled:opacity-40" style={fieldStyle}>
                  <Minus className="w-4 h-4" aria-hidden="true" />
                </button>
                <input aria-label={t("Quantity of {name}", { name: p.name })} value={cart[p.id] ?? ""} onChange={(e) => setQty(p.id, e.target.value)}
                  disabled={(out && !cart[p.id]) || sale.isPending} inputMode="decimal" autoComplete="off" placeholder="0"
                  className="w-16 h-11 text-center rounded-lg text-base sm:text-sm font-semibold border disabled:opacity-40" style={fieldStyle} />
                <button type="button" aria-label={t("Add one {name}", { name: p.name })} disabled={out || sale.isPending} onClick={() => bump(p, 1)}
                  className="w-11 h-11 rounded-full flex items-center justify-center disabled:opacity-40" style={yellowButton}>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
        {/* Teléfono: el total acompaña mientras se recorre la lista; al llegar a la venta se queda atrás */}
        {lines.length > 0 && (
          <div className="fiao-sale-bar lg:hidden">
            <span className="fiao-num text-lg font-extrabold">{money(total)}</span>
            <button type="button" onClick={() => ticket.current?.scrollIntoView({ block: "center" })} className="min-h-11 rounded-full px-5 text-sm font-bold" style={yellowButton}>{t("Review sale")}</button>
          </div>
        )}
      </div>

      <form ref={ticket} onSubmit={submit} className="h-fit min-w-0 rounded-3xl p-5 lg:sticky lg:top-24" style={{ ...innerCardStyle, gridArea: "ticket" }}>
        <h2 className="mb-2 text-base font-bold" style={{ color: "var(--text)" }}>{t("Sale")}</h2>
        {lines.length === 0 ? (
          <p className="text-sm mb-4" style={muted}>{t("Add products with the + button.")}</p>
        ) : (
          <ul className="fiao-ruled mb-1">
            {lines.map((l) => (
              <li key={l.product.id} className="flex justify-between gap-2 py-2 text-sm" style={{ color: "var(--text)" }}>
                <span className="min-w-0 break-words">{formatQty(l.qty)} {t("×")} {l.product.name}</span>
                <span className="fiao-num font-semibold whitespace-nowrap">{money(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mb-5 flex items-baseline justify-between border-t-[1.5px] border-dashed pt-3 text-base font-bold" style={{ color: "var(--text)", borderColor: "var(--border-cream)" }}>
          <span>{t("Total")}</span>
          <span className="fiao-num text-3xl font-extrabold tracking-tight"><span className="fiao-marker">{money(total)}</span></span>
        </div>
        {client && total > 0 && <p className="fiao-num -mt-3 mb-5 text-right text-sm" style={muted}><span className="block">{t("Will owe")} <b style={{ color: "var(--text)" }}>{money(balanceAfter(client.balance, String(total), "fiado"))}</b></span></p>}

        <label htmlFor="sale-due" className={labelClass} style={muted}>
          {t("Due date (empty =")} {settings.default_due_days} {t("days,")} <span className="whitespace-nowrap">{shortYmd(addDays(today, settings.default_due_days), locale)})</span>
        </label>
        <input id="sale-due" type="date" min={today} value={due} onChange={(e) => draft.update({ due: e.target.value })} className={`${input} mb-3`} style={fieldStyle} />
        <label htmlFor="sale-note" className={labelClass} style={muted}>{t("Note (optional)")}</label>
        <input id="sale-note" value={note} onChange={(e) => draft.update({ note: e.target.value })} autoComplete="off" placeholder={t("Picked up by his son")} className={`${input} mb-4`} style={fieldStyle} />

        <button type="submit" disabled={sale.isPending} className="min-h-12 w-full rounded-full text-[0.9375rem] font-bold disabled:opacity-60" style={redButton}>
          {sale.isPending ? t("Saving...") : t("Register credit sale")}
        </button>
        <Note note={message} />
      </form>
    </div>
  );
}
