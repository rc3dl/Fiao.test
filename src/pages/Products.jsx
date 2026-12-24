import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { archiveProduct, fetchProducts, PRODUCT_KEYS } from "@/api/productsApi";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import InventoryTab from "@/components/products/InventoryTab";
import ProductModal from "@/components/products/ProductModal";
import SaleTab from "@/components/products/SaleTab";
import { useSaleDraft } from "@/components/products/useSaleDraft";
import Chip from "@/components/shared/Chip";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { useLanguage } from "@/contexts/LanguageContext";
import { DEFAULT_CATEGORIES } from "@/lib/products";
import { confirmAction } from "@/native/confirm";

const TABS = {
  Inventory: {
    label: "Inventory",
    title: "Your inventory, always exact",
    help: "Add, edit and track your products. Use the search bar to look up items.",
  },
  Fiado: {
    label: "Register Fiado Sale",
    title: "Register a fiado sale",
    help: "Pick the customer and the products. The debt is registered and your stock goes down automatically.",
  },
};

export default function Products() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("Inventory");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // null | { product } (product = null para "nuevo")
  const [note, setNote] = useState(null);
  const draft = useSaleDraft();

  const query = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const products = useMemo(() => query.data ?? [], [query.data]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => !q || p.name.toLowerCase().includes(q) || (p.category || "").toLowerCase().includes(q));
  }, [products, search]);
  const categories = useMemo(() => [...new Set([...DEFAULT_CATEGORIES, ...products.map((p) => p.category).filter(Boolean)])], [products]);

  const archive = useMutation({
    mutationFn: archiveProduct,
    onError: (e) => setNote({ type: "error", text: e.message }),
    onSettled: () => {
      PRODUCT_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
    },
  });
  const remove = async (product) => {
    setNote(null);
    const ok = await confirmAction(t("Remove {name}? It will leave your inventory. Past sales keep their history.", { name: product.name }));
    if (ok) archive.mutate(product.id);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div data-tour="products-tabs" className="flex flex-wrap gap-2 mt-2">
            {Object.entries(TABS).map(([key, { label }]) => (
              <Chip key={key} onPage active={tab === key} onClick={() => setTab(key)} data-tour={`products-tab-${key.toLowerCase()}`}>
                {t(label)}
              </Chip>
            ))}
          </div>
        </div>

        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
          <div data-tour="products-content" className="rounded-3xl p-5 sm:p-8" style={{ backgroundColor: "var(--surface-alt)" }}>
            <h1 className="font-bold text-3xl sm:text-4xl mb-2" style={{ color: "var(--text)", fontFamily: "Poppins" }}>{t(TABS[tab].title)}</h1>
            <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>{t(TABS[tab].help)}</p>
            <SearchField data-tour="products-search" className="mb-6 max-w-md" value={search} onChange={setSearch} label={t("Search products...")} />
            <Note note={note} className="mb-4" />

            <QueryState query={query} loading="Loading products..." failed="Could not load products:">
              {tab === "Fiado" ? (
                <SaleTab products={products} visible={visible} draft={draft} />
              ) : (
                <InventoryTab products={products} visible={visible} removing={archive.isPending}
                  onAdd={() => setModal({ product: null })} onEdit={(product) => setModal({ product })} onRemove={remove} />
              )}
            </QueryState>
          </div>
        </div>
      </main>
      <Footer />

      {modal && <ProductModal product={modal.product} categories={categories} onClose={() => setModal(null)} />}
    </div>
  );
}
