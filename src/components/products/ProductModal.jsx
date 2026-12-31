import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addProduct, editProduct, PRODUCT_KEYS } from "@/api/productsApi";
import Modal from "@/components/shared/Modal";
import Note from "@/components/shared/Note";
import { fieldStyle, labelClass, muted, plainButton, redButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { UNITS, validateProduct } from "@/lib/products";
import { createRequestKey } from "@/lib/requestKey";

const input = "w-full rounded-xl px-4 py-2.5 text-base sm:text-sm border";

// Ventana para crear (product = null) o editar un producto.
export default function ProductModal({ product, categories, onClose }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isNew = !product;
  const [requestKey] = useState(() => createRequestKey());
  const [form, setForm] = useState({
    name: product?.name || "",
    category: product?.category || "",
    price: product ? String(product.price) : "",
    stock: product ? String(product.stock) : "",
    unit: product?.unit || "unit",
    min_stock: product ? String(product.min_stock) : "",
    image_url: product?.image_url || "",
  });
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: (/** @type {Record<string, any>} */ values) =>
      isNew ? addProduct({ ...values, request_id: requestKey.for(values) }) : editProduct(product, values),
    onSuccess: onClose,
    onError: (e) => setError(e.message),
    onSettled: () => {
      PRODUCT_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
  });

  const submit = (e) => {
    e.preventDefault();
    const result = validateProduct(form);
    setError(result.error || "");
    if (!result.error) save.mutate(result.values);
  };

  const field = (key, label, props = {}) => (
    <label className="block min-w-0">
      <span className={labelClass} style={muted}>{t(label)}</span>
      <input value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} autoComplete="off" className={input} style={fieldStyle} {...props} />
    </label>
  );

  return (
    <Modal title={isNew ? t("New product") : t("Edit product")} onClose={onClose} busy={save.isPending}>
      <form onSubmit={submit} className="space-y-4">
        {field("name", "Product name *", { autoFocus: true, placeholder: t("Rice") })}
        {field("category", "Category", { list: "product-categories", placeholder: t("Pantry") })}
        <datalist id="product-categories">
          {categories.map((c) => (
            <option key={c} value={c} label={t(c)} />
          ))}
        </datalist>
        <div className="grid grid-cols-2 gap-3">
          {field("price", "Price (B/.) *", { inputMode: "decimal", placeholder: "0.95" })}
          <label className="block min-w-0">
            <span className={labelClass} style={muted}>{t("Sold by")}</span>
            <select value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} className={input} style={fieldStyle}>
              {UNITS.map((u) => (
                <option key={u} value={u}>{t(u)}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {field("stock", "Stock *", { inputMode: "decimal", placeholder: "38" })}
          {field("min_stock", "Alert below", { inputMode: "decimal", placeholder: "5" })}
        </div>
        {field("image_url", "Image link (optional)", { inputMode: "url", placeholder: "https://..." })}

        <Note note={error ? { type: "error", text: error } : null} className="" />

        <div className="flex gap-2 pt-1">
          <button type="submit" disabled={save.isPending} className="flex-1 py-3 rounded-full font-bold text-sm disabled:opacity-60" style={redButton}>
            {save.isPending ? t("Saving...") : isNew ? t("Add product") : t("Save changes")}
          </button>
          <button type="button" onClick={onClose} disabled={save.isPending} className="px-5 py-3 rounded-full font-bold text-sm border disabled:opacity-60" style={plainButton}>
            {t("Cancel")}
          </button>
        </div>
      </form>
    </Modal>
  );
}
