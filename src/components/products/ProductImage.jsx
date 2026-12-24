import { useState } from "react";

// Miniatura de 44 px; sin foto (o si no carga) queda la inicial. Es decorativa: el nombre siempre está escrito al lado.
export default function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  const photo = product.image_url && !failed;
  return (
    <span aria-hidden="true" className="relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg text-base font-semibold"
      style={{ backgroundColor: "var(--surface-alt)", color: "var(--text-muted)" }}>
      {photo ? (
        <img src={product.image_url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        [...product.name.trim()][0]?.toUpperCase()
      )}
    </span>
  );
}
