import { useMemo } from "react";
import { Pencil, Trash2 } from "lucide-react";
import ProductImage from "@/components/products/ProductImage";
import { innerCardStyle, muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { isLowStock, money } from "@/lib/credit";
import { stockLabel } from "@/lib/products";
import SyncBadge from "@/native/SyncBadge";

const iconButton = "flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-60";

// Pestaña "Inventory": qué se está acabando y una ficha por producto (precio y existencias a la vista).
export default function InventoryTab({ products, visible, onEdit, onRemove, removing }) {
  const { t, locale } = useLanguage();
  const lowStock = useMemo(() => products.filter(isLowStock), [products]);

  return (
    <>
      {lowStock.length > 0 && (
        <p className="mb-5 break-words rounded-2xl px-4 py-3 text-sm font-medium" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
          <b>{lowStock.length} {lowStock.length === 1 ? t("product is") : t("products are")} {t("running low or out of stock:")}</b>{locale.startsWith("zh") ? "" : " "}
          {lowStock.slice(0, 4).map((p) => p.name).join(", ")}
          {lowStock.length > 4 ? ` ${t("and {count} more", { count: lowStock.length - 4 })}` : ""}
        </p>
      )}

      {visible.length === 0 && (
        <p role="status" className="py-8 text-center text-sm" style={muted}>
          {products.length === 0 ? t("Your inventory is empty. Add your first product.") : t("No products match your search.")}
        </p>
      )}

      <ul data-tour="products-grid" className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
        {visible.map((p) => {
          const low = isLowStock(p);
          return (
            <li key={p.id} className="flex min-w-0 gap-3 rounded-2xl p-3" style={innerCardStyle}>
              <span className="relative flex h-16 w-16 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl" style={{ backgroundColor: "var(--warn-bg)" }}>
                <ProductImage key={p.image_url} product={p} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="line-clamp-2 break-words text-[0.9375rem] font-bold leading-snug" style={{ color: "var(--text)" }}>{p.name}</h2>
                {p.category && <p className="truncate text-xs" style={muted}>{t(p.category)}</p>}
                <p className="fiao-num mt-1 text-lg font-extrabold leading-tight" style={{ color: "var(--text)" }}>{money(p.price)}</p>
                <p className={`mt-0.5 text-[0.8125rem] ${low ? "font-semibold" : ""}`} style={{ color: low ? "var(--bad-text)" : "var(--text-muted)" }}>
                  {Number(p.stock) <= 0 ? t("Out of stock") : t("{stock} left", { stock: stockLabel(p, t) })}
                </p>
                <SyncBadge status={p._sync} />
              </div>
              <div className="-mr-1 -mt-1 flex flex-shrink-0 flex-col">
                <button type="button" onClick={() => onEdit(p)} aria-label={`${t("Edit")} ${p.name}`} className={iconButton} style={{ color: "var(--text)" }}>
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => onRemove(p)} disabled={removing} aria-label={`${t("Remove")} ${p.name}`} className={iconButton} style={{ color: "var(--bad-text)" }}>
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
