// Todas las pantallas, en teléfono y escritorio, en claro y oscuro: accesibilidad (axe), desborde y textos sin traducir.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { expect, signIn, test } from "./helpers.mjs";

const AXE = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const PUBLIC = ["/", "/login", "/register", "/forgot-password", "/reset-password", "/privacy", "/terms", "/no-existe"];
const PRIVATE = ["/dashboard", "/clients", "/credit", "/products", "/reports", "/profile", "/contact"];
const SCREENS = { telefono: { width: 360, height: 740 }, escritorio: { width: 1440, height: 900 } };

// Lo que solo se ve al abrirlo: [pantalla, qué se pulsa, qué debe aparecer]
const OPENED = [
  ["/dashboard", "[data-tour=nav-menu]", "header a[href$='/profile']"],
  ["/dashboard", "[data-tour=bell] button:visible", "[role=dialog]"],
  ["/clients", "[data-tour=clients-new]", "[role=dialog]"],
  ["/clients", "[data-tour=clients-table] button:visible", "[role=dialog]"],
  ["/products", "[data-tour=products-add]", "[role=dialog]"],
  ["/products", "[data-tour=products-tab-fiado]", "#sale-customer"],
];

async function problems(page, path, open, expected) {
  await page.goto(path);
  await page.locator("h1").first().waitFor();
  await page.waitForLoadState("networkidle").catch(() => {});
  if (open) {
    await page.locator(open).first().click({ timeout: 10_000 });
    await page.locator(expected).filter({ visible: true }).first().waitFor({ timeout: 10_000 });
  }
  // El color de una pestaña cambia poco a poco: se mide cuando las transiciones (no los spinners sin fin) han terminado.
  await page.evaluate(() => Promise.all(document.getAnimations()
    .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime))
    .map((a) => a.finished.catch(() => {}))));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  await page.evaluate(AXE);
  const violations = await page.evaluate(async () => {
    const result = await /** @type {any} */ (window).axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"] });
    return result.violations.flatMap((v) => v.nodes.map((node) => `${v.id}: ${node.target.join(" ")} ${node.any[0]?.message ?? ""}`));
  });
  return [...(overflow > 0 ? [`se desborda ${overflow}px`] : []), ...violations].map((text) => `${path} ${open ?? ""} · ${text}`);
}

for (const [screen, viewport] of Object.entries(SCREENS)) {
  for (const theme of ["light", "dark"]) {
    test(`${screen}, tema ${theme}: sin problemas de accesibilidad ni desborde`, async ({ page }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await page.addInitScript((value) => localStorage.setItem("fiao-theme", value), theme);
      const found = [];
      for (const path of PUBLIC) found.push(...(await problems(page, path)));
      await signIn(page);
      for (const path of PRIVATE) found.push(...(await problems(page, path)));
      if (screen === "telefono") for (const state of OPENED) found.push(...(await problems(page, ...state)));
      expect(found).toEqual([]);
    });
  }
}
