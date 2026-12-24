// La O del logo como recurso gráfico. size y grosor en píxeles; la posición la pone className.
/** @param {{ size: number, color?: string, className?: string }} props */
export default function BrandRing({ size, color = "#F9D103", className = "" }) {
  return <span aria-hidden="true" className={`fiao-ring ${className}`} style={{ width: size, borderWidth: Math.round(size * 0.19), borderColor: color }} />;
}
