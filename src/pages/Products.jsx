import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { archiveProduct, fetchProducts, PRODUCT_KEYS } from "@/api/productsApi";
import { Plus } from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import InventoryTab from "@/components/products/InventoryTab";
import ProductModal from "@/components/products/ProductModal";
import SaleTab from "@/components/products/SaleTab";
import { useSaleDraft } from "@/components/products/useSaleDraft";
import Chip from "@/components/shared/Chip";
import Note from "@/components/shared/Note";
import FirstTip from "@/tour/FirstTip";
import PageHeading from "@/components/shared/PageHeading";
import QueryState from "@/components/shared/QueryState";
import SearchField from "@/components/shared/SearchField";
import { cardStyle, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { DEFAULT_CATEGORIES } from "@/lib/products";
import { confirmAction } from "@/native/confirm";

const TABS = { Inventory: "Inventory", Fiado: "Register Fiado Sale" };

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

  const searchField = <SearchField data-tour="products-search" className="mb-5 max-w-md" value={search} onChange={setSearch} label={t("Search products...")} />;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <PageHeading title={t("Products")} lead={products.length > 0 ? t(products.length === 1 ? "1 product in your inventory" : "{count} products in your inventory", { count: products.length }) : ""}>
            {tab === "Inventory" && (
              <button type="button" data-tour="products-add" onClick={() => setModal({ product: null })} className="flex min-h-12 flex-shrink-0 items-center gap-2 self-start rounded-full px-6 text-sm font-bold sm:self-auto" style={yellowButton}>
                <Plus className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> {t("New product")}
              </button>
            )}
          </PageHeading>
          <FirstTip id="products" className="mb-4" />
          <div data-tour="products-tabs" className="mb-4 flex flex-wrap gap-2">
            {Object.entries(TABS).map(([key, label]) => (
              <Chip key={key} onPage active={tab === key} onClick={() => setTab(key)} data-tour={`products-tab-${key.toLowerCase()}`}>
                {t(label)}
              </Chip>
            ))}
          </div>

          <div data-tour="products-content" className="rounded-[28px] p-4 sm:p-6" style={cardStyle}>
            {tab === "Inventory" && searchField}
            <Note note={note} className="mb-4" />

            <QueryState query={query} loading="Loading products..." failed="Could not load products:">
              {tab === "Fiado" ? (
                <SaleTab products={products} visible={visible} draft={draft} searchField={searchField} />
              ) : (
                <InventoryTab products={products} visible={visible} removing={archive.isPending}
                  onEdit={(product) => setModal({ product })} onRemove={remove} />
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
