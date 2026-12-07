// Calcula la relación de contraste WCAG 2.x entre los pares de tokens de la PREVIEW.
// Uso: node scripts/contrast-check.mjs   (sin dependencias; termina con código 1 si algún par obligatorio falla)
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lin = (c) => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

export const TOKENS = {
  light: {
    pageBg: "#FFFDF0", surface: "#FFFFFF", surfaceTint: "#FFFBEB", textPrimary: "#2D2926", textSecondary: "#5F574C",
    textFaint: "#6F6659", brand: "#B91C1C", brandFill: "#B91C1C", brandFillHover: "#991B1B", accent: "#F9D103", onAccent: "#2D2926", onBrand: "#FFFFFF",
    borderStrong: "#8A8068", focus: "#B91C1C",
    okText: "#065F46", okBg: "#D1FAE5", warnText: "#7A3510", warnBg: "#FEF3C7", badText: "#991B1B", badBg: "#FEE2E2", infoText: "#1E3A8A", infoBg: "#DBEAFE",
  },
  dark: {
    pageBg: "#1B1614", surface: "#27201C", surfaceTint: "#221B18", textPrimary: "#F2E9DA", textSecondary: "#CBBDA6",
    textFaint: "#B3A68F", brand: "#F0897F", brandFill: "#B91C1C", brandFillHover: "#DC2626", accent: "#F9D103", onAccent: "#2D2926", onBrand: "#FFFFFF",
    borderStrong: "#8C7F6C", focus: "#F9D103",
    okText: "#86E0B7", okBg: "#143D2E", warnText: "#F2C766", warnBg: "#4A3512", badText: "#F4A6A6", badBg: "#4D2020", infoText: "#BFDBFE", infoBg: "#1E3A5F",
  },
};

// [descripción, primer plano, fondo, mínimo exigido]
export const pairs = (t) => [
  ["texto principal / página", t.textPrimary, t.pageBg, 4.5],
  ["texto principal / superficie", t.textPrimary, t.surface, 4.5],
  ["texto secundario / página", t.textSecondary, t.pageBg, 4.5],
  ["texto secundario / superficie", t.textSecondary, t.surface, 4.5],
  ["texto tenue (metadatos) / superficie", t.textFaint, t.surface, 4.5],
  ["rojo de marca (texto, enlaces) / superficie", t.brand, t.surface, 4.5],
  ["rojo de marca (texto, enlaces) / página", t.brand, t.pageBg, 4.5],
  ["texto sobre botón primario", t.onBrand, t.brandFill, 4.5],
  ["texto sobre botón primario (hover)", t.onBrand, t.brandFillHover, 4.5],
  ["texto oscuro sobre amarillo", t.onAccent, t.accent, 4.5],
  ["borde de control / superficie (componente)", t.borderStrong, t.surface, 3],
  ["anillo de foco / superficie (componente)", t.focus, t.surface, 3],
  ["anillo de foco / página (componente)", t.focus, t.pageBg, 3],
  ["éxito texto / fondo", t.okText, t.okBg, 4.5],
  ["advertencia texto / fondo", t.warnText, t.warnBg, 4.5],
  ["error texto / fondo", t.badText, t.badBg, 4.5],
  ["información texto / fondo", t.infoText, t.infoBg, 4.5],
];

if (import.meta.url === `file://${process.argv[1]}`) {
  let fails = 0;
  for (const [mode, t] of Object.entries(TOKENS)) {
    console.log(`\n== ${mode} ==`);
    for (const [name, fg, bg, min] of pairs(t)) {
      const r = ratio(fg, bg);
      const ok = r >= min;
      if (!ok) fails += 1;
      console.log(`${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1 (mín ${min})  ${name}  ${fg} / ${bg}`);
    }
  }
  console.log(fails ? `\n${fails} par(es) no cumplen WCAG 2.2 AA` : "\nTodos los pares cumplen WCAG 2.2 AA");
  process.exit(fails ? 1 : 0);
}
