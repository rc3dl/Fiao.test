// La interfaz de la app Android en el navegador: el puente de Capacitor se finge, así que sus complementos no responden.
// Sirve para medidas y navegación; no sustituye al emulador ni a un teléfono.
import { expect, signIn, test } from "./helpers.mjs";

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, failOnConsoleError: false });
test.beforeEach(({ page }) => page.addInitScript(() => { window.androidBridge = { postMessage() {} }; }));

test("Android: «Nuevo cliente» y «Nuevo producto» se ven sin bajar, y siguen ahí al bajar", async ({ page }) => {
  await signIn(page);
  for (const [path, button] of [["/clients", "clients-new"], ["/products", "products-add"]]) {
    await page.goto(path);
    const fab = page.locator(`[data-tour=${button}]`);
    await expect(fab).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(fab).toBeInViewport({ ratio: 1 });
  }
});

test("Android: desde el inicio se anota un fiado o un pago", async ({ page }) => {
  await signIn(page);
  for (const [name, query] of [["Anotar fiado", "fiado"], ["Registrar pago", "pago"]]) {
    await page.goto("/dashboard");
    const link = page.locator("[data-tour=dash-quick]").getByRole("link", { name });
    await expect(link).toBeInViewport({ ratio: 1 });
    await link.click();
    await page.waitForURL(`**/credit?new=${query}`);
  }
});

test("Android: lo que se toca mide al menos 48 px", async ({ page }) => {
  const small = () => page.evaluate(() =>
    [...document.querySelectorAll("button, a, select, input:not([type=checkbox]):not([type=radio])")]
      .filter((el) => !el.closest("[data-tour-overlay], [inert]") && !el.matches("p a, .fiao-client a, .sr-only, .fiao-auth-panel a"))
      .map((el) => {
        const box = el.getBoundingClientRect();
        const after = getComputedStyle(el, "::after");
        const extra = after.content !== "none" && after.position === "absolute" ? -2 * parseFloat(after.top) || 0 : 0;
        return { text: (el.innerText || el.getAttribute("aria-label") || el.id || "").trim().slice(0, 30), height: Math.round(box.height + extra), shown: box.width > 1 && box.height > 1 };
      })
      .filter((el) => el.shown && el.height < 48)
      .map((el) => `${el.text}: ${el.height}`));
  await page.goto("/login");
  await page.locator("button.oauth-provider-button").first().waitFor();
  expect(await small(), "/login").toEqual([]);
  await signIn(page);
  for (const path of ["/dashboard", "/clients", "/products", "/credit", "/reports", "/profile"]) {
    await page.goto(path);
    await page.locator("main").waitFor();
    await page.waitForLoadState("networkidle");
    expect.soft(await small(), path).toEqual([]);
  }
});
