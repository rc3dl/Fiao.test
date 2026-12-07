// Contratos de la PREVIEW de remodelación: comprobaciones estáticas (sin navegador ni dependencias).
// Protegen lo que la remodelación no debe romper: rutas, elementos del tutorial, aislamiento de Android,
// ausencia de imágenes de terceros y coherencia entre los tokens CSS y la tabla de contraste.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";
import "../src/lib/preview-translations.js";
import { translations } from "../src/lib/translations.js";
import { TOKENS, pairs, ratio } from "../scripts/contrast-check.mjs";

const read = (p) => readFileSync(p, "utf8");
const walk = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
const srcFiles = walk("src").filter((f) => /\.(jsx?|mjs)$/.test(f));
const ROUTES = ["/", "/login", "/register", "/forgot-password", "/reset-password", "/privacy", "/terms", "/setup", "/dashboard", "/profile", "/credit", "/products", "/clients", "/reports", "/contact", "*"];

test("App.jsx conserva todas las rutas existentes", () => {
  const app = read("src/App.jsx");
  const paths = [...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]);
  for (const route of ROUTES) assert.ok(paths.includes(route), `falta la ruta ${route}`);
});
test("la navegación del shell solo apunta a rutas que existen", () => {
  const app = read("src/App.jsx");
  const paths = new Set([...app.matchAll(/path="([^"]+)"/g)].map((m) => m[1]));
  const nav = read("src/components/shell/navModel.js");
  const navPaths = [...nav.matchAll(/path: "([^"]+)"/g)].map((m) => m[1]);
  assert.ok(navPaths.length >= 7);
  for (const p of navPaths) assert.ok(paths.has(p), `la ruta ${p} del menú no existe en App.jsx`);
});
test("el shell web solo se monta fuera de Android", () => {
  const app = read("src/App.jsx");
  assert.match(app, /IS_NATIVE \? <Outlet \/> : <WebShell \/>/);
  for (const f of srcFiles.filter((x) => x.startsWith("src/native/") || x.startsWith("src/offline/"))) {
    const text = read(f);
    assert.doesNotMatch(text, /components\/shell|styles\/fiao-system/, `${f} no debe depender del shell web`);
  }
});
test("cada elemento data-tour que usa el tutorial sigue existiendo", () => {
  const steps = read("src/tour/tourSteps.js");
  const targets = new Set([...steps.matchAll(/(?:target|mobileTarget):\s*"([^"]+)"/g)].map((m) => m[1]));
  assert.ok(targets.size > 10);
  const all = srcFiles.map(read).join("\n");
  const templatePrefixes = [...all.matchAll(/data-tour=\{\`([^$\`]*)\$\{/g)].map((m) => m[1]);
  for (const target of targets) {
    const literal = all.includes(`data-tour="${target}"`) || all.includes(`"data-tour": "${target}"`) || all.includes(`tour: "${target}"`);
    const templated = templatePrefixes.some((prefix) => prefix && target.startsWith(prefix));
    assert.ok(literal || templated, `no se encuentra data-tour="${target}"`);
  }
});
test("los logotipos originales siguen en /public", () => {
  for (const f of ["Logo-fiao-120x40.svg", "Logo-fiao-200x67.svg", "Logo-fiao-300x100.svg", "Logo-fiao-64x64.svg", "Logo-fiao-1024x1024.png"]) assert.ok(existsSync(join("public", f)), `falta public/${f}`);
});
test("la web pública y los componentes de marca no cargan imágenes de terceros", () => {
  const files = ["src/pages/Home.jsx", "src/components/PhoneMockup.jsx", "src/components/Navbar.jsx", "src/components/Footer.jsx", ...srcFiles.filter((f) => /components\/(brand|marketing)\//.test(f))];
  for (const f of files) {
    const text = read(f);
    assert.doesNotMatch(text, /(src|href)=["'` ]?https?:\/\/[^"'` ]*\.(png|jpe?g|webp|avif|gif|svg)/i, `${f} enlaza una imagen externa`);
    assert.doesNotMatch(text, /url\(["']?https?:/i, `${f} usa una imagen de fondo externa`);
  }
});
test("las claves nuevas de navegación existen en español e inglés", () => {
  for (const key of ["creditPayments", "productsInventory", "help", "settings", "mainNav", "secondaryNav", "skipToContent", "collapseMenu", "expandMenu"]) {
    assert.ok(translations.es.nav[key], `falta nav.${key} en es`);
    assert.ok(translations.en.nav[key], `falta nav.${key} en en`);
  }
});
test("el CSS del sistema define los mismos tokens que la tabla de contraste y cumplen WCAG 2.2 AA", () => {
  const css = read("src/styles/fiao-system.css");
  const block = (selector) => {
    const start = css.indexOf(`${selector} {`) >= 0 ? css.indexOf(`${selector} {`) : css.indexOf(`${selector}{`);
    return css.slice(start, css.indexOf("}", start));
  };
  const val = (b, name) => {
    const raw = (b.match(new RegExp(`--${name}:\\s*(#[0-9A-Fa-f]{3}|#[0-9A-Fa-f]{6})`)) || [])[1];
    return raw ? (raw.length === 4 ? "#" + [...raw.slice(1)].map((c) => c + c).join("") : raw).toUpperCase() : undefined;
  };
  const map = { pageBg: "fiao-page-bg", surface: "fiao-surface", textPrimary: "fiao-text-primary", textSecondary: "fiao-text-secondary", textFaint: "fiao-text-faint",
    brand: "fiao-brand-text", accent: "fiao-brand-accent", onAccent: "fiao-on-accent", onBrand: "fiao-on-brand", borderStrong: "fiao-border-strong", focus: "fiao-focus-ring",
    okText: "fiao-success", okBg: "fiao-success-bg", warnText: "fiao-warning", warnBg: "fiao-warning-bg", badText: "fiao-danger", badBg: "fiao-danger-bg", infoText: "fiao-info", infoBg: "fiao-info-bg" };
  for (const [mode, selector] of [["light", ":root"], ["dark", ".dark"]]) {
    const b = block(selector);
    for (const [key, cssName] of Object.entries(map)) assert.equal(val(b, cssName), TOKENS[mode][key].toUpperCase(), `${mode}: --${cssName} no coincide`);
    for (const [name, fg, bg, min] of pairs(TOKENS[mode])) assert.ok(ratio(fg, bg) >= min, `${mode}: ${name} (${ratio(fg, bg).toFixed(2)}:1) no llega a ${min}:1`);
  }
});
