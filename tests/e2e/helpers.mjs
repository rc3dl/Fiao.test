import { test as base, expect } from "@playwright/test";

const API = "http://127.0.0.1:54399";
const post = (path, body) => fetch(`${API}${path}`, { method: "POST", body: JSON.stringify(body) }).then((r) => r.json());

// Fallos simulados: { match, action: "drop" | "status" | "lose-response", times, status, ms }
export const fail = (...faults) => post("/__faults", faults);
export const calls = async (match) =>
  (await fetch(`${API}/__requests`).then((r) => r.json())).filter((r) => new RegExp(match).test(`${r.method} ${r.path}`)).length;

let n = 0;
// kind: "demo" (con datos), "vacio" (configurada, sin datos), "nuevo" (sin configurar)
export async function signIn(page, kind = "demo") {
  const { email, password } = await post("/__users", { email: `${kind}${Date.now()}${(n += 1)}@fiao.test`, kind });
  await page.goto("/login");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill(password);
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(kind === "nuevo" ? "**/setup" : "**/dashboard");
  return email;
}

export const test = base.extend({
  // Todo error de consola inesperado hace fallar la prueba. Las que provocan fallos de red lo desactivan.
  failOnConsoleError: [true, { option: true }],
  page: async ({ page, failOnConsoleError }, use) => {
    await fail();
    const errors = [];
    page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    // El mapa de la portada usa mosaicos de internet: sus avisos no son de la app.
    page.on("console", (m) => m.type() === "error" && !/openfreemap|tiles|fonts\.g|net::ERR/i.test(`${m.text()} ${m.location().url}`) && errors.push(m.text()));
    await use(page);
    if (failOnConsoleError) expect(errors).toEqual([]);
  },
});
export { expect };
