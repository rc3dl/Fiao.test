import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { fetchLedger, LEDGER_KEYS } from "@/api/creditApi";
import { PRODUCT_KEYS, registerFiadoSale } from "@/api/productsApi";
import ProductImage from "@/components/products/ProductImage";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import { fieldStyle, innerCardStyle, labelClass, muted, redButton, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { addDays, effectiveLimit, money, shortYmd, todayPanama } from "@/lib/credit";
import { cartLines, cartProblem, cartTotal, checkSale, formatQty, parseQty, unitName } from "@/lib/products";
import { useSelectedClient } from "@/lib/useSelectedClient";
import SyncBadge from "@/native/SyncBadge";

const input = "w-full rounded-xl px-4 py-2.5 text-base sm:text-sm border";

// Pestaña "Register Fiado Sale": elegir cliente y productos, y registrar todo en un solo paso.
// products = todo el inventario | visible = los que coinciden con la búsqueda
export default function SaleTab({ products, visible, draft }) {
  const query = useQuery({ queryKey: ["credit"], queryFn: fetchLedger });
  return (
    <QueryState query={query} loading="Loading..." failed="Could not load customers:">
      {query.data && <SaleForm products={products} visible={visible} draft={draft} {...query.data} />}
    </QueryState>
  );
}

function SaleForm({ products, visible, draft, clients, names, settings }) {
  const { t, locale } = useLanguage();
  const queryClient = useQueryClient();
  const { client, clientId, select, missing } = useSelectedClient(clients);
  const [message, setMessage] = useState(null);
  const { cart, due, note } = draft;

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

  const setQty = (id, value) => {
    setMessage(null);
    draft.setQty(id, value);
  };
  const bump = (product, delta) => {
    const current = parseQty(cart[product.id]);
    const next = Math.max(0, (Number.isNaN(current) ? 0 : current) + delta);
    setQty(product.id, next === 0 ? "" : formatQty(next));
  };

  const submit = (e) => {
    e.preventDefault();
    const problem =
      cartProblem(cart, products) ||
      checkSale({ lines, client, limit, autoBlock: settings.auto_block }) ||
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

  if (!clientId) {
    return (
      <div className="py-10 text-center">
        <p className="font-bold mb-1" style={{ color: "var(--text)" }}>{t("You need a customer first")}</p>
        <p className="text-sm mb-4" style={muted}>{t("Register who you sell on credit to.")}</p>
        <Link to="/clients" className="inline-flex min-h-11 items-center px-5 rounded-full text-sm font-bold" style={yellowButton}>{t("Go to Clients")}</Link>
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
    <div className="grid lg:grid-cols-3 gap-5">
      <div className="min-w-0 lg:col-span-2 space-y-2">
        {visible.length === 0 && <p className="py-6 text-center text-sm" style={muted}>{t("No products match your search.")}</p>}
        {visible.map((p) => {
          const out = Number(p.stock) <= 0;
          const inCart = lines.some((l) => l.product.id === p.id);
          return (
            <div key={p.id} className="flex flex-wrap sm:flex-nowrap items-center justify-end gap-3 p-3 rounded-xl" style={innerCardStyle}>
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
                    {money(p.price)} · {out ? t("Out of stock") : `${formatQty(p.stock)} ${t(unitName(p.stock, p.unit))} ${t("left")}`}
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
      </div>

      <form onSubmit={submit} className="min-w-0 rounded-2xl p-5 h-fit lg:sticky lg:top-24" style={innerCardStyle}>
        <label htmlFor="sale-customer" className={labelClass} style={muted}>{t("Customer")}</label>
        <select id="sale-customer" value={client ? clientId : ""} onChange={(e) => { select(e.target.value); setMessage(null); }} disabled={sale.isPending}
          className={`${input} font-semibold mb-2 disabled:opacity-60`} style={fieldStyle}>
          {missing && <option value="" disabled>{t("Choose a customer")}</option>}
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {client ? (
          <p className="text-xs mb-4" style={muted}>
            {t("Debt")} {money(client.balance)} {t("· Limit")} {money(limit)} {t("· Room left")} {money(Math.max(0, limit - client.balance))}
          </p>
        ) : (
          <Note className="mb-4" note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] || t("That customer") } }} />
        )}

        <h2 className="font-bold text-sm mb-2" style={{ color: "var(--text)" }}>{t("Sale")}</h2>
        {lines.length === 0 ? (
          <p className="text-sm mb-4" style={muted}>{t("Add products with the + button.")}</p>
        ) : (
          <ul className="space-y-1.5 mb-3">
            {lines.map((l) => (
              <li key={l.product.id} className="flex justify-between text-sm gap-2" style={{ color: "var(--text)" }}>
                <span className="min-w-0 break-words">{formatQty(l.qty)} {t("×")} {l.product.name}</span>
                <span className="font-semibold whitespace-nowrap">{money(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="flex items-baseline justify-between font-bold text-base pt-3 mb-5" style={{ color: "var(--text)", borderTop: "1px solid var(--border-cream)" }}>
          <span>{t("Total")}</span>
          <span className="text-2xl font-extrabold tracking-tight"><span className="fiao-marker">{money(total)}</span></span>
        </div>

        <label htmlFor="sale-due" className={labelClass} style={muted}>
          {t("Due date (empty =")} {settings.default_due_days} {t("days,")} {shortYmd(addDays(today, settings.default_due_days), locale)})
        </label>
        <input id="sale-due" type="date" min={today} value={due} onChange={(e) => draft.update({ due: e.target.value })} className={`${input} mb-3`} style={fieldStyle} />
        <label htmlFor="sale-note" className={labelClass} style={muted}>{t("Note (optional)")}</label>
        <input id="sale-note" value={note} onChange={(e) => draft.update({ note: e.target.value })} autoComplete="off" placeholder={t("Picked up by his son")} className={`${input} mb-4`} style={fieldStyle} />

        <button type="submit" disabled={sale.isPending} className="w-full py-3 rounded-full font-bold text-sm disabled:opacity-60" style={redButton}>
          {sale.isPending ? t("Saving...") : t("Register Fiado Sale")}
        </button>
        <Note note={message} />
      </form>
    </div>
  );
}
