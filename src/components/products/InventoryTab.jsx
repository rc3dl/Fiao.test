import { useMemo } from "react";
import { Bell } from "lucide-react";
import ProductImage from "@/components/products/ProductImage";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { isLowStock, money } from "@/lib/credit";
import { formatQty, unitName } from "@/lib/products";
import SyncBadge from "@/native/SyncBadge";

const COLUMNS = "md:grid md:grid-cols-[2.75rem_minmax(0,1fr)_6.5rem_7.5rem_10rem] md:items-center md:gap-x-4";

// Pestaña "Inventory": la lista de productos y el aviso de pocas existencias.
export default function InventoryTab({ products, visible, onEdit, onAdd, onRemove, removing }) {
  const { t } = useLanguage();
  const lowStock = useMemo(() => products.filter(isLowStock), [products]);

  if (products.length === 0) {
    return (
      <div data-tour="products-grid" className="border-y py-7" style={{ borderColor: "var(--rule)" }}>
        <p className="mb-4 text-sm" style={muted}>{t("Your inventory is empty. Start here.")}</p>
        <button type="button" onClick={onAdd} className="btn btn-plain">{t("Add product")}</button>
      </div>
    );
  }

  return (
    <>
      {lowStock.length > 0 && (
        <div className="mb-5 flex items-center gap-3 rounded-lg px-4 py-3 text-sm" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
          <Bell className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
          <p className="min-w-0 break-words" style={{ overflowWrap: "anywhere" }}>
            <span className="font-semibold">{t("Inventory Alert:")}</span>{" "}
            {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low or out of stock:")}{" "}
            {lowStock.slice(0, 4).map((p) => p.name).join(", ")}
            {lowStock.length > 4 ? ` ${t("and {count} more", { count: lowStock.length - 4 })}` : ""}
          </p>
        </div>
      )}

      {visible.length === 0 ? (
        <p data-tour="products-grid" role="status" className="border-y py-7 text-sm" style={{ ...muted, borderColor: "var(--rule)" }}>{t("No products match your search.")}</p>
      ) : (
        <div data-tour="products-grid">
          <div aria-hidden="true" className={`hidden border-b py-2 text-xs font-semibold ${COLUMNS}`} style={{ ...muted, borderColor: "var(--text)" }}>
            <span className="col-span-2">{t("Product")}</span><span className="text-right">{t("Price")}</span><span className="text-right">{t("Stock")}</span><span />
          </div>
          <ul className="ruled border-b max-md:border-t" style={{ borderColor: "var(--rule)" }}>
            {visible.map((p) => {
              const low = isLowStock(p);
              const tone = Number(p.stock) <= 0 ? "bad" : "warn";
              return (
                <li key={p.id} className={`flex flex-wrap items-start gap-x-3 py-3 ${COLUMNS}`}>
                  <ProductImage key={p.image_url} product={p} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[0.9375rem] font-semibold" style={{ overflowWrap: "anywhere" }}>{p.name}</h2>
                    {p.category && <p className="text-[0.8125rem]" style={{ ...muted, overflowWrap: "anywhere" }}>{t(p.category)}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      {low && (
                        <span className="mt-1 inline-block rounded px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}>
                          {tone === "bad" ? t("Out of stock") : t("Running low")}
                        </span>
                      )}
                      <SyncBadge status={p._sync} />
                    </div>
                  </div>
                  <div className="flex-shrink-0 text-right md:contents">
                    <p className="fig text-[0.9375rem] font-semibold md:text-right">{money(p.price)}</p>
                    <p className="fig text-[0.8125rem] md:text-right md:text-[0.9375rem]" style={{ color: low ? `var(--${tone}-text)` : "var(--text-muted)" }}>
                      <span className="sr-only">{t("Stock:")} </span>{formatQty(p.stock)} {t(unitName(p.stock, p.unit))}
                    </p>
                  </div>
                  <div className="-mr-2 flex w-full justify-end md:w-auto">
                    <button type="button" onClick={() => onEdit(p)} aria-label={`${t("Edit")} ${p.name}`} className="btn btn-text" style={{ color: "var(--text)" }}>
                      {t("Edit")}
                    </button>
                    <button type="button" onClick={() => onRemove(p)} disabled={removing} aria-label={`${t("Remove")} ${p.name}`} className="btn btn-text" style={{ color: "var(--bad-text)" }}>
                      {t("Remove")}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
