// Fotografías de marca. Los archivos aprobados viven en src/assets/brand/ y se empaquetan con la
// aplicación (sin enlaces a terceros ni peticiones a CDN). Ver docs/brand-assets.md.
//
// Convención de nombres:  <nombre>.webp   o variantes responsive   <nombre>-<ancho>.webp
// (p. ej. hero-shop-owner-wide-640.webp, -1280.webp, -1920.webp). También se aceptan avif, jpg y jpeg.
//
// BRAND_PHOTOS guarda el texto alternativo y las dimensiones de cada foto cuando se incorpora.
// El texto alternativo debe describir lo que realmente muestra la foto elegida, por eso no hay
// entradas de ejemplo: sin archivo aprobado, la sección usa su alternativa.
//   "hero-shop-owner-wide": { alt: { es: "…", en: "…" }, width: 1600, height: 900 },
export const BRAND_PHOTOS = {};

// Si la carpeta no existe o está vacía, el resultado es {}.
const FILES = import.meta.glob("/src/assets/brand/*.{webp,avif,jpg,jpeg}", { eager: true, query: "?url", import: "default" });

/** Devuelve { src, srcSet } de la foto `name`, o null si no hay archivo. */
export function resolveBrandPhoto(name) {
  let single = null;
  const variants = [];
  for (const [path, url] of Object.entries(FILES)) {
    const base = (path.split("/").pop() || "").replace(/\.(webp|avif|jpe?g)$/i, "");
    if (base === name) single = String(url);
    const match = base.match(/^(.*)-(\d{3,4})$/);
    if (match && match[1] === name) variants.push({ width: Number(match[2]), url: String(url) });
  }
  variants.sort((a, b) => a.width - b.width);
  if (variants.length > 0) {
    return { src: variants[variants.length - 1].url, srcSet: variants.map((v) => `${v.url} ${v.width}w`).join(", ") };
  }
  return single ? { src: single, srcSet: undefined } : null;
}

export const hasBrandPhoto = (name) => resolveBrandPhoto(name) !== null;
