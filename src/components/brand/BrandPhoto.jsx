import React, { useMemo, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { BRAND_PHOTOS, resolveBrandPhoto } from "@/lib/brandPhotos";

/**
 * Fotografía de marca con tamaño reservado (sin saltos de diseño), carga diferida y texto alternativo
 * tomado del registro. Si el archivo no existe o no carga, devuelve `fallback`.
 * La foto no debe usarse como fondo de texto largo ni para tapar caras o manos con texto.
 */
export default function BrandPhoto({ name, ratio = "16 / 9", sizes = "100vw", priority = false, className = "", fallback = null }) {
  const { language } = useLanguage();
  const [failed, setFailed] = useState(false);
  const found = useMemo(() => resolveBrandPhoto(name), [name]);
  if (!found || failed) return fallback;

  const meta = BRAND_PHOTOS[name];
  const alt = meta?.alt?.[language === "en" ? "en" : "es"] ?? "";
  return (
    <div className={`fx-photo ${className}`.trim()} style={{ aspectRatio: ratio }}>
      <img
        src={found.src}
        srcSet={found.srcSet}
        sizes={sizes}
        alt={alt}
        width={meta?.width}
        height={meta?.height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
      />
    </div>
  );
}
