// La interfaz de la app Android en el navegador: el puente de Capacitor se finge, así que sus complementos no responden.
// Sirve para medidas y navegación; no sustituye al emulador ni a un teléfono.
import { expect, signIn, test } from "./helpers.mjs";

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true, failOnConsoleError: false });
test.beforeEach(({ page }) => page.addInitScript(() => { window.androidBridge = { postMessage() {} }; }));

test("Android: se puede elegir chino antes de iniciar sesión y la preferencia sobrevive a una recarga", async ({ page }) => {
  await page.goto("/login");
  const selector = page.getByTestId("language-select");
  const cases = [
    { locale: "zh-Hans", title: "欢迎回来", email: "电子邮箱", password: "密码", submit: "登录" },
    { locale: "zh-Hant-TW", title: "歡迎回來", email: "電子郵件", password: "密碼", submit: "登入" },
  ];

  for (const item of cases) {
    await selector.selectOption(item.locale);
    await expect(page.locator("html")).toHaveAttribute("lang", item.locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.title);
    await expect(page.getByLabel(item.email)).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
    await expect(page.getByRole("button", { name: item.submit })).toBeVisible();

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", item.locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(item.title);
    await expect(page.getByLabel(item.email)).toBeVisible();
    await expect(page.locator("#password")).toBeVisible();
  }
});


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

test("Android: la libreta sale por Compartir sin teléfonos, salvo que se pidan", async ({ page }) => {
  // Compartir se finge: guarda lo que recibiría Android y contesta que el menú se abrió.
  await page.addInitScript(() => {
    window.Capacitor = {
      PluginHeaders: [{ name: "Fiao", methods: [{ name: "shareFile", rtype: "promise" }] }],
      nativePromise: async (_plugin, _method, options) => { window.shared = options; return {}; },
    };
  });
  await signIn(page);
  await page.goto("/profile");
  const phones = page.getByRole("switch", { name: "Incluir teléfonos" });
  await expect(phones).not.toBeChecked();
  const share = async () => {
    await page.getByRole("button", { name: "Guardar o compartir mi libreta" }).click();
    await expect(page.getByText(/Elige dónde guardarla\. Las deudas del archivo suman B\/\. [\d.]+/)).toBeVisible();
    const { name, data } = await page.evaluate(() => window.shared);
    expect(name).toMatch(/^fiao-libreta-[\d-]+\.xlsx$/);
    return Buffer.from(data, "base64").toString("utf8");
  };
  const hidden = await share();
  expect(hidden).toContain("Cliente Demo Uno");
  expect(hidden).not.toContain("6000-0001");
  await phones.click();
  expect(await share()).toContain("6000-0001");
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

// Un dedo de verdad (toques del navegador). steps: posiciones verticales; hold: pausa en ms antes de soltar.
async function finger(page, x, steps, { gap = 16, hold = 0 } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const send = (type, y) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x, y }] });
  await send("touchStart", steps[0]);
  for (const y of steps.slice(1)) {
    await page.waitForTimeout(gap);
    await send("touchMove", y);
  }
  await page.waitForTimeout(hold);
  await send("touchEnd");
}
const down = (from, distance, count = 12) => Array.from({ length: count + 1 }, (_, i) => from + (distance * i) / count);
const topOf = async (sheet) => Math.round((await sheet.boundingBox()).y);
async function settled(sheet) {
  let last = NaN;
  await expect.poll(async () => { const now = await topOf(sheet); const same = now === last; last = now; return same; }).toBe(true);
  return last;
}

test("Android: la hoja «Más» sigue al dedo, vuelve si se suelta pronto y se cierra con un gesto", async ({ page }) => {
  await signIn(page);
  const sheet = page.getByRole("dialog", { name: "Más" });
  await page.locator("[data-tour=nav-menu]").getByRole("button", { name: "Más" }).click();
  const top = await settled(sheet);

  await finger(page, 180, down(top + 12, 70), { hold: 150 }); // corto y sin impulso
  await expect(sheet).toBeVisible();
  await expect.poll(() => topOf(sheet)).toBe(top);

  await finger(page, 180, down(top + 12, 120, 2), { gap: 0 }); // corto y rápido
  await expect(sheet).toHaveCount(0);

  await page.locator("[data-tour=nav-menu]").getByRole("button", { name: "Más" }).click();
  await settled(sheet);
  await finger(page, 180, down(top + 12, 330), { hold: 150 }); // más de la mitad, despacio
  await expect(sheet).toHaveCount(0);
});

test("Android: una hoja con contenido largo primero se desplaza y solo arriba del todo se arrastra", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 420 });
  await signIn(page);
  await page.locator("[data-tour=nav-menu]").getByRole("button", { name: "Más" }).click();
  const sheet = page.getByRole("dialog", { name: "Más" });
  const top = await settled(sheet);
  await sheet.evaluate((el) => el.scrollTo(0, 120));
  await finger(page, 180, down(top + 150, 60), { hold: 150 });
  await expect(sheet).toBeVisible();
  expect(await topOf(sheet)).toBe(top);
  expect(await sheet.evaluate((el) => el.scrollTop)).toBeLessThan(120);
});

test("Android: mientras se guarda, la hoja no se cierra arrastrando", async ({ page }) => {
  await signIn(page);
  await page.goto("/clients");
  await page.locator("[data-tour=clients-new]").click();
  const sheet = page.locator('.fixed.inset-0 > [role="dialog"]');
  const top = await settled(sheet);
  await sheet.evaluate((el) => el.setAttribute("data-busy", ""));
  await finger(page, 180, down(top + 8, 300, 4));
  await expect.poll(() => topOf(sheet)).toBe(top);
  await sheet.evaluate((el) => el.removeAttribute("data-busy"));
  await finger(page, 180, down(top + 8, 300, 4));
  await expect(sheet).toHaveCount(0);
});

test("Android: los cinco nombres de la barra caben en los cuatro idiomas y con letra grande", async ({ page }) => {
  await signIn(page);
  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 700 });
    for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
      await page.evaluate((lang) => localStorage.setItem("fiao-language", lang), language);
      for (const size of ["", "15px"]) {
        await page.goto("/clients");
        await expect(page.locator("html")).toHaveAttribute("lang", language);
        const dock = page.locator("[data-tour=nav-menu]");
        const labels = dock.locator(".fiao-tab-label");
        await expect(labels).toHaveCount(5);
        if (language.startsWith("zh-")) {
          for (const label of await labels.allTextContents()) {
            expect(label.trim(), `${language} tab label: ${label}`).toMatch(/\p{Script=Han}/u);
          }
        }
        if (size) {
          await page.addStyleTag({ content: `.fiao-tab-label { font-size: ${size} !important }` });
          await dock.evaluate((el) => { el.style.width = `${el.offsetWidth - 1}px`; }); // el observador vuelve a medir
          await page.waitForTimeout(100);
        }
        const over = await dock.evaluate((el) => [...el.querySelectorAll(".fiao-tab")].filter((tab) => {
          const label = tab.querySelector(".fiao-tab-label").getBoundingClientRect();
          const box = tab.getBoundingClientRect();
          return label.left < box.left || label.right > box.right || label.width < 10;
        }).map((tab) => tab.textContent));
        expect(over, `${width} ${language} ${size}`).toEqual([]);
      }
    }
  }
});

test("Android sin conexión: se crea un cliente, se le fía y se le cobra; lo no confirmado no sale por WhatsApp hasta sincronizar", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/credit?new=fiado");
  const picker = page.locator("[data-tour=credit-customer]");
  await expect(picker.locator("button").first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);

  await picker.locator("input[type=search]").fill("Olga Nueva");
  await picker.getByRole("button", { name: "Crear a Olga Nueva" }).click();
  const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });
  await dialog.getByPlaceholder("6123-4567").fill("6999-0009");
  await dialog.getByRole("button", { name: "Agregar cliente" }).click();
  const card = page.locator("[data-tour=credit-card]");
  await expect(card).toContainText("Olga Nueva");
  await page.locator("#fiado-amount").fill("8");
  await page.locator("[data-tour=credit-new] button[type=submit]").click();
  await expect(card).toContainText("8.00");
  await page.locator("[data-tour=credit-tab-pago]").click();
  await page.locator("#pay-amount").fill("3");
  await page.locator("[data-tour=credit-payment] button[type=submit]").click();
  await expect(card).toContainText("5.00");
  await expect(page.getByRole("button", { name: "Dar constancia al cliente" })).toHaveCount(0);

  await card.getByRole("button", { name: "Recordar por WhatsApp" }).click();
  const sheet = page.locator("[data-tour=clients-reminder]");
  await sheet.getByRole("switch").click();
  await expect(sheet).toContainText("tiene cambios sin confirmar");
  await expect(sheet.getByRole("button", { name: "Abrir en WhatsApp" })).toBeDisabled();

  await context.setOffline(false);
  await expect(sheet.locator("[data-message]")).toContainText("Total pendiente: B/. 5.00", { timeout: 30_000 });
  await expect(sheet.locator("[data-message]")).toContainText("− B/. 3.00");
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/android-detalle.png` });

  // El sello «Al día» no se adelanta: sale cuando el pago que salda la cuenta queda confirmado.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await context.setOffline(true);
  await page.locator("#pay-amount").fill("5");
  await page.locator("[data-tour=credit-payment] button[type=submit]").click();
  await expect(card).toContainText(/B\/\.\s0\.00/);
  await expect(card.locator(".fiao-stamp")).toHaveCount(0);
  await context.setOffline(false);
  await expect(card.locator(".fiao-stamp")).toHaveText("Al día", { timeout: 30_000 });

  await page.goto("/clients");
  await expect(page.getByRole("link", { name: "Olga Nueva" })).toHaveCount(1);
});

test("Android: el inicio enseña a los atrasados en renglones, con el atraso en una línea y las existencias debajo", async ({ page }) => {
  await signIn(page);
  const panel = page.locator("[data-tour=dash-collect]");
  await expect(panel.getByRole("heading", { name: /^Atrasados/ })).toBeInViewport();
  const row = panel.getByRole("link", { name: /Cliente Demo Dos/ });
  await expect(row).toContainText(/\d+ días · B\/\.\s[\d.]+/);
  await expect(row).toHaveAttribute("href", /\/credit\?client=.+&new=pago/);
  const late = row.locator("span", { hasText: /^\d+ días · / }).last();
  expect(await late.evaluate((el) => el.offsetHeight / Number.parseFloat(getComputedStyle(el).lineHeight))).toBeLessThan(1.5);
  await expect(panel.getByRole("link", { name: "Todos los clientes" })).toBeVisible();
  await expect(page.locator("[data-tour=dash-stats]")).toContainText("Clientes con deuda");
  const stock = page.getByRole("link", { name: /pocas existencias/ });
  expect((await stock.boundingBox()).y).toBeGreaterThan((await panel.boundingBox()).y);
  const bell = await page.locator("[data-tour=bell] > button").boundingBox();
  expect([Math.round(bell.width), Math.round(bell.height)]).toEqual([40, 40]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("Android: «volver» cierra la práctica y la ayuda de la página, no la app", async ({ page }) => {
  await signIn(page);
  await page.goto("/clients");
  const back = () => page.evaluate(() => window.dispatchEvent(new CustomEvent("fiao:back", { cancelable: true })));
  const more = async (name) => {
    await page.locator("[data-tour=nav-menu]").getByRole("button", { name: "Más" }).click();
    await page.getByRole("button", { name }).click();
  };
  await more("Práctica rápida");
  await expect(page.locator("[data-practice]")).toBeVisible();
  await back();
  await expect(page.locator("[data-practice]")).toHaveCount(0);

  await more("Ayuda de esta página");
  await page.locator("[data-help=clients-reminder]").click();
  await expect(page.locator("[data-help-answer]")).toContainText("Toca a quien te debe y, en su cuenta");
  await back(); // de la respuesta a las dudas
  await expect(page.locator("[data-page-help]")).toBeVisible();
  await back();
  await expect(page.locator("[data-page-help]")).toHaveCount(0);
  expect(new URL(page.url()).pathname).toBe("/clients");
});
