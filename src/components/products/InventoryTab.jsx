import { useMemo } from "react";
import { Bell, Pencil, Plus, Trash2 } from "lucide-react";
import ProductImage from "@/components/products/ProductImage";
import { innerCardStyle, muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { isLowStock, money } from "@/lib/credit";
import { formatQty, unitName } from "@/lib/products";
import SyncBadge from "@/native/SyncBadge";

// Pestaña "Inventory": tarjetas de producto, aviso de poco stock y botón para agregar.
export default function InventoryTab({ products, visible, onEdit, onAdd, onRemove, removing }) {
  const { t } = useLanguage();
  const lowStock = useMemo(() => products.filter(isLowStock), [products]);
  const noMatches = products.length > 0 && visible.length === 0;

  return (
    <>
      {lowStock.length > 0 && (
        <div className="flex items-center gap-3 p-4 rounded-xl mb-6" style={{ backgroundColor: "var(--warn-bg)", border: "1px solid #F9D103" }}>
          <Bell className="w-5 h-5 flex-shrink-0" style={{ color: "var(--warn-text)" }} aria-hidden="true" />
          <p className="min-w-0 break-words text-sm" style={{ color: "var(--warn-text)" }}>
            <span className="font-bold">{t("Inventory Alert:")}</span>{" "}
            {lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low or out of stock:")}{" "}
            {lowStock.slice(0, 4).map((p) => p.name).join(", ")}
            {lowStock.length > 4 ? ` ${t("and {count} more", { count: lowStock.length - 4 })}` : ""}
          </p>
        </div>
      )}

      {noMatches && <p className="pb-6 text-center text-sm" style={muted}>{t("No products match your search.")}</p>}

      <div data-tour="products-grid" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,11.5rem),1fr))] gap-4">
        {visible.map((p) => {
          const low = isLowStock(p);
          return (
            <article key={p.id} className="flex min-w-0 sm:flex-col rounded-2xl overflow-hidden" style={innerCardStyle}>
              <div className="relative flex w-24 shrink-0 items-center justify-center sm:w-auto sm:aspect-[4/3]" style={{ backgroundColor: "var(--surface)" }}>
                <ProductImage key={p.image_url} product={p} />
              </div>
              <div className="flex min-w-0 flex-1 flex-col p-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  {p.category && (
                    <span className="inline-block max-w-full truncate px-2.5 py-0.5 rounded-full text-xs font-semibold" style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}>
                      {t(p.category)}
                    </span>
                  )}
                  <SyncBadge status={p._sync} />
                </div>
                <h2 className="font-bold text-sm mb-0.5 break-words" style={{ color: "var(--text)" }}>{p.name}</h2>
                <p className="font-bold text-base mb-1" style={{ color: "var(--accent-text)" }}>{money(p.price)}</p>
                <p className="text-xs mb-3" style={{ color: low ? "var(--bad-text)" : "var(--text-muted)" }}>
                  {t("Stock:")} {formatQty(p.stock)} {t(unitName(p.stock, p.unit))}
                  {low ? (Number(p.stock) <= 0 ? t(" · Out of stock") : t(" · Running low")) : ""}
                </p>
                <div className="mt-auto flex flex-wrap gap-2">
                  <button type="button" onClick={() => onEdit(p)} aria-label={`${t("Edit")} ${p.name}`}
                    className="flex min-h-11 flex-1 basis-14 items-center justify-center gap-1.5 px-1 rounded-lg text-xs font-semibold"
                    style={{ backgroundColor: "var(--surface)", color: "var(--text)", border: "1px solid var(--border-cream)" }}>
                    <Pencil className="w-3 h-3 shrink-0" aria-hidden="true" /> {t("Edit")}
                  </button>
                  <button type="button" onClick={() => onRemove(p)} disabled={removing} aria-label={`${t("Remove")} ${p.name}`}
                    className="flex min-h-11 flex-1 basis-14 items-center justify-center gap-1.5 px-1 rounded-lg text-xs font-semibold disabled:opacity-60"
                    style={{ backgroundColor: "var(--bad-bg)", color: "var(--bad-text)" }}>
                    <Trash2 className="w-3 h-3 shrink-0" aria-hidden="true" /> {t("Remove")}
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        <button type="button" data-tour="products-add" onClick={onAdd} className="rounded-2xl flex flex-col items-center justify-center p-6 sm:min-h-[200px]" style={{ border: "2px dashed var(--switch-off)" }}>
          <span className="w-14 h-14 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: "#F9D103" }}>
            <Plus className="w-6 h-6" style={{ color: "var(--on-yellow)" }} aria-hidden="true" />
          </span>
          <span className="font-bold text-sm" style={{ color: "var(--text)" }}>{t("Add New Product")}</span>
          <span className="text-xs mt-1" style={muted}>
            {products.length === 0 ? t("Your inventory is empty. Start here.") : t("Create a new item")}
          </span>
        </button>
      </div>

      <div className="mt-8 p-5 rounded-2xl" style={{ backgroundColor: "var(--surface)", border: "1px solid var(--border-cream)" }}>
        <h2 className="font-bold text-base mb-1" style={{ color: "var(--text)" }}>{t("Digital Catalog")}</h2>
        <p className="text-sm" style={muted}>
          {t("Coming soon: share your products in a digital catalog so customers can see what's available — no more printed lists or outdated price tags.")}
        </p>
      </div>
    </>
  );
}
