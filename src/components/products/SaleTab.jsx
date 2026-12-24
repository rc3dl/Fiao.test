import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Minus, Plus } from "lucide-react";
import { fetchLedger, LEDGER_KEYS } from "@/api/creditApi";
import { PRODUCT_KEYS, registerFiadoSale } from "@/api/productsApi";
import ProductImage from "@/components/products/ProductImage";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { addDays, effectiveLimit, money, shortYmd, todayPanama } from "@/lib/credit";
import { cartLines, cartProblem, cartTotal, checkSale, formatQty, parseQty, unitName } from "@/lib/products";
import { useSelectedClient } from "@/lib/useSelectedClient";
import SyncBadge from "@/native/SyncBadge";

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
      <div className="border-y py-7" style={{ borderColor: "var(--rule)" }}>
        <p className="font-semibold">{t("You need a customer first")}</p>
        <p className="mb-4 mt-1 text-sm" style={muted}>{t("Register who you sell on credit to.")}</p>
        <Link to="/clients" className="btn btn-primary">{t("Go to Clients")}</Link>
      </div>
    );
  }
  if (products.length === 0) {
    return (
      <div className="border-y py-7" style={{ borderColor: "var(--rule)" }}>
        <p className="font-semibold">{t("Your inventory is empty")}</p>
        <p className="mt-1 text-sm" style={muted}>{t("Add products in the Inventory tab, then come back to register a sale.")}</p>
      </div>
    );
  }

  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="min-w-0">
        {visible.length === 0 ? (
          <p className="border-y py-7 text-sm" style={{ ...muted, borderColor: "var(--rule)" }}>{t("No products match your search.")}</p>
        ) : (
          <ul className="ruled border-y" style={{ borderColor: "var(--rule)" }}>
            {visible.map((p) => {
              const out = Number(p.stock) <= 0;
              const inCart = lines.some((l) => l.product.id === p.id);
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2 py-3">
                  <div className="flex min-w-0 flex-1 basis-48 items-center gap-3">
                    <ProductImage key={p.image_url} product={p} />
                    <div className="min-w-0 flex-1">
                      <p className="text-[0.9375rem] font-semibold" style={{ overflowWrap: "anywhere" }}>{p.name}</p>
                      <p className="text-[0.8125rem]" style={{ color: out ? "var(--bad-text)" : "var(--text-muted)" }}>
                        <span className="fig">{money(p.price)}</span> · {out ? t("Out of stock") : <span className="fig">{formatQty(p.stock)} {t(unitName(p.stock, p.unit))} {t("left")}</span>}
                      </p>
                      <SyncBadge status={p._sync} />
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 items-center gap-1.5">
                    <button type="button" aria-label={t("Remove one {name}", { name: p.name })} disabled={!inCart || sale.isPending} onClick={() => bump(p, -1)}
                      className="btn btn-plain w-11 !px-0">
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <input aria-label={t("Quantity of {name}", { name: p.name })} value={cart[p.id] ?? ""} onChange={(e) => setQty(p.id, e.target.value)}
                      disabled={(out && !cart[p.id]) || sale.isPending} inputMode="decimal" autoComplete="off" placeholder="0"
                      className="field fig w-16 px-1 text-center font-semibold" />
                    <button type="button" aria-label={t("Add one {name}", { name: p.name })} disabled={out || sale.isPending} onClick={() => bump(p, 1)}
                      className="btn btn-plain w-11 !px-0">
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form onSubmit={submit} className="sheet min-w-0 p-5">
        <label htmlFor="sale-customer" className="field-label">{t("Customer")}</label>
        <select id="sale-customer" value={client ? clientId : ""} onChange={(e) => { select(e.target.value); setMessage(null); }} disabled={sale.isPending}
          className="field mb-2 font-semibold">
          {missing && <option value="" disabled>{t("Choose a customer")}</option>}
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {client ? (
          <p className="mb-5 text-[0.8125rem]" style={muted}>
            {t("Debt")} {money(client.balance)} {t("· Limit")} {money(limit)} {t("· Room left")} {money(Math.max(0, limit - client.balance))}
          </p>
        ) : (
          <Note className="mb-5" note={{ type: "error", text: "{name} is no longer in your list. Choose another customer.", vars: { name: names[clientId] || t("That customer") } }} />
        )}

        <h2 className="border-b pb-1.5 text-sm font-semibold" style={{ borderColor: "var(--text)" }}>{t("Sale")}</h2>
        {lines.length === 0 ? (
          <p className="py-3 text-sm" style={muted}>{t("Add products with the + button.")}</p>
        ) : (
          <ul className="ruled">
            {lines.map((l) => (
              <li key={l.product.id} className="flex justify-between gap-3 py-2 text-sm">
                <span className="min-w-0" style={{ overflowWrap: "anywhere" }}>{formatQty(l.qty)} {t("×")} {l.product.name}</span>
                <span className="fig font-semibold">{money(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 border-t pt-3" style={{ borderColor: "var(--rule)" }}>
          <span className="font-semibold">{t("Total")}</span>
          <span className="fig text-[2.25rem] font-bold leading-tight tracking-tight"><span className="marker">{money(total)}</span></span>
        </div>

        <label htmlFor="sale-due" className="field-label">
          {t("Due date (empty =")} {settings.default_due_days} {t("days,")} {shortYmd(addDays(today, settings.default_due_days), locale)})
        </label>
        <input id="sale-due" type="date" min={today} value={due} onChange={(e) => draft.update({ due: e.target.value })} className="field mb-4" />
        <label htmlFor="sale-note" className="field-label">{t("Note (optional)")}</label>
        <input id="sale-note" value={note} onChange={(e) => draft.update({ note: e.target.value })} autoComplete="off" placeholder={t("Picked up by his son")} className="field mb-5" />

        <button type="submit" disabled={sale.isPending} className="btn btn-primary w-full">
          {sale.isPending ? t("Saving...") : t("Register Fiado Sale")}
        </button>
        <Note note={message} />
      </form>
    </div>
  );
}
