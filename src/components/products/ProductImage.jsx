import { useState } from "react";
import { Cookie, Croissant, CupSoda, Milk, Package, SprayCan, Wheat } from "lucide-react";

const ICONS = { Pantry: Wheat, Bakery: Croissant, Beverages: CupSoda, Dairy: Milk, Snacks: Cookie, Cleaning: SprayCan };

// Foto del producto (llena su caja, que debe ser "relative" y tener tamaño propio); si no hay o no carga, el dibujo de su
// categoría. Es decorativo: el nombre siempre está escrito al lado.
export default function ProductImage({ product, small = false }) {
  const [failed, setFailed] = useState(false);
  if (!product.image_url || failed) {
    const Icon = ICONS[product.category] ?? Package;
    return <Icon className={small ? "w-5 h-5" : "w-9 h-9"} strokeWidth={small ? 2 : 1.6} style={{ color: "var(--warn-text)" }} aria-hidden="true" />;
  }
  return (
    <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
  );
}
