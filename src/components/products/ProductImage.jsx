import { useState } from "react";
import { Package } from "lucide-react";

// Foto del producto (llena su caja, que debe ser "relative" y tener tamaño propio); si no hay o no carga, un icono. La imagen es decorativa: el nombre siempre está escrito al lado.
export default function ProductImage({ product, small = false }) {
  const [failed, setFailed] = useState(false);
  if (!product.image_url || failed) {
    return <Package className={small ? "w-5 h-5" : "w-10 h-10"} style={{ color: "var(--text-faint)" }} aria-hidden="true" />;
  }
  return (
    <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 w-full h-full object-cover" />
  );
}
