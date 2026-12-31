// Recorridos completos en el navegador: lo que hace el tendero cada día, y lo que pasa cuando falla la red.
import { readFile } from "node:fs/promises";
import { calls, expect, fail, signIn, test } from "./helpers.mjs";

const CREDIT = "/rest/v1/credit_entries";
const history = (page) => page.locator("[data-tour=credit-history]");
const form = (page) => page.locator("form[data-tour=credit-new]");
const answer = (page) => page.locator("[data-help-answer]");
const openHelp = async (page) => {
  const button = page.locator("[data-tour=tour-button]");
  await page.locator("[data-tour=tour-button]:visible, button[data-tour=nav-menu]:visible").first().waitFor();
  if (await button.isVisible()) return button.click();
  await page.locator("button[data-tour=nav-menu]").click();
  await page.getByRole("button", { name: "Ayuda de esta página" }).click();
};
const accountOf = async (page, name) => {
  await page.goto("/clients");
  return page.locator("[data-tour=clients-table]").getByRole("link", { name }).getAttribute("href");
};
const cardDebt = (page) => page.locator("[data-tour=credit-card]");

async function openCustomer(page, name) {
  await page.goto("/credit");
  await page.locator("[data-tour=credit-pick]").filter({ hasText: name }).click();
  await expect(cardDebt(page)).toContainText(name);
}

test("configurar una cuenta nueva y registrar el primer cliente", async ({ page }) => {
  await signIn(page, "nuevo");
  await page.locator("[name=full_name]").fill("Persona Nueva");
  await page.locator("[name=store_name]").fill("Tienda Nueva");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/clients");
  // En una cuenta nueva el tutorial se abre solo: se cierra como lo haría la persona.
  await page.locator("[data-tour-overlay]").waitFor({ timeout: 4000 }).then(() => page.keyboard.press("Escape")).catch(() => {});
  await page.locator("[data-tour=clients-new]").click();
  const dialog = page.getByRole("dialog");
  await dialog.locator("input").first().fill("Primer Cliente");
  await dialog.getByRole("button", { name: "Agregar cliente" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator("[data-tour=clients-main]")).toContainText("Primer Cliente");
});

test("fiado y abono: el saldo cambia y un doble clic no lo duplica", async ({ page }) => {
  await signIn(page);
  await openCustomer(page, "Cliente Demo Seis");
  const before = await calls(`POST ${CREDIT}`);
  await page.locator("#fiado-amount").fill("12,50");
  await form(page).locator("button[type=submit]").dblclick();
  await expect(cardDebt(page)).toContainText("12.50");
  await expect(form(page).getByRole("status")).toHaveText("Fiado de B/. 12.50 anotado a Cliente Demo Seis. Ahora debe B/. 12.50.");
  expect((await calls(`POST ${CREDIT}`)) - before).toBe(1);

  await page.locator("[data-tour=credit-tab-pago]").click();
  await page.locator("#pay-amount").fill("2.50");
  await expect(page.locator("#pay-amount-after")).toContainText("10.00"); // cómo quedará, antes de guardar
  await page.locator("form[data-tour=credit-payment] button[type=submit]").click();
  await expect(cardDebt(page)).toContainText("10.00");
  await expect(page.locator("form[data-tour=credit-payment]").getByRole("status")).toHaveText("Pago de B/. 2.50 de Cliente Demo Seis registrado. Ahora debe B/. 10.00.");
  await expect(history(page).locator("li")).toHaveCount(2);

  await page.getByText("¿Te equivocaste al anotar?").click();
  await expect(page.getByText("Anoté un pago de más")).toBeVisible();
});

const practice = (page) => page.locator("[data-practice]");

async function finishPractice(page) {
  const box = practice(page);
  await box.getByRole("button", { name: /^Pan/ }).click();
  await box.getByRole("button", { name: /^Leche/ }).click();
  await expect(box).toContainText("Quedará debiendo B/. 3.50");
  await box.getByRole("button", { name: "Registrar fiado" }).click();
  await expect(box).toContainText("Pan, Leche");
  await box.getByRole("button", { name: "Registrar pago" }).click();
  await expect(box).toContainText("B/. 2.50"); // lo que quedó debiendo sale en la lista
  await box.getByRole("button", { name: /Vecina Demo/ }).click();
  await expect(box.getByRole("status")).toContainText("todavía está a tiempo");
  await box.getByRole("button", { name: /Don Prueba/ }).click();
  await expect(box).toContainText("¿Te equivocaste al anotar?");
}

test("la práctica enseña anotar, cobrar y a quién, sin tocar los datos", async ({ page }) => {
  await signIn(page);
  await page.goto("/profile");
  const write = "(POST|PATCH|PUT|DELETE) /rest/v1/";
  await page.waitForLoadState("networkidle");
  const before = await calls(write);
  await page.getByRole("button", { name: "Practicar" }).click();
  await finishPractice(page);
  await practice(page).getByRole("button", { name: "Listo" }).click();
  await expect(practice(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Practicar" })).toBeFocused();
  expect(await calls(write)).toBe(before);
  await page.goto("/clients");
  await expect(page.locator("[data-tour=clients-main]")).toContainText("Cliente Demo Uno");
  await expect(page.locator("[data-tour=clients-main]")).not.toContainText("Doña Ejemplo");
  await expect(page.locator("[data-first-tip]")).toHaveCount(0); // quien ya conocía la app no recibe consejos
});

test("cuenta nueva: la práctica sale una sola vez y los consejos, al usar cada pantalla", async ({ page }) => {
  await signIn(page, "nuevo");
  await page.locator("[name=full_name]").fill("Persona Nueva");
  await page.locator("[name=store_name]").fill("Tienda Nueva");
  await page.getByRole("button", { name: "Guardar y continuar" }).click();
  await expect(practice(page)).toBeVisible({ timeout: 10_000 });
  await finishPractice(page);
  await practice(page).getByRole("button", { name: "Ir a mis clientes" }).click();
  await page.waitForURL("**/clients");
  const tip = page.locator("[data-first-tip=clients]");
  await expect(tip).toContainText("Con el nombre basta");
  await tip.getByRole("button", { name: "Entendido" }).click();
  await expect(tip).toHaveCount(0);

  await page.goto("/dashboard");
  await expect(page.locator("[data-tour=dash-quick]")).toBeVisible();
  await page.waitForTimeout(2000); // más que la espera del arranque automático
  await expect(practice(page)).toHaveCount(0);
  await page.goto("/clients");
  await expect(page.locator("[data-tour=clients-main]")).toBeVisible();
  await expect(tip).toHaveCount(0);

  await page.locator("[data-tour=clients-new]").click();
  await page.getByRole("dialog").locator("input").first().fill("Primer Cliente");
  await page.getByRole("dialog").getByRole("button", { name: "Agregar cliente" }).click();
  await openCustomer(page, "Primer Cliente");
  await expect(page.locator("[data-first-tip=fix]")).toHaveCount(0); // sin nada anotado no hay qué corregir
  await page.locator("#fiado-amount").fill("4");
  await form(page).locator("button[type=submit]").click();
  await expect(page.locator("[data-first-tip=fix]")).toContainText("Si te equivocas");
});

test("la práctica se puede saltar con el botón y con Esc", async ({ page }) => {
  await signIn(page);
  await page.goto("/profile");
  for (const leave of [() => practice(page).getByRole("button", { name: "Saltar" }).click(), () => page.keyboard.press("Escape")]) {
    await page.getByRole("button", { name: "Practicar" }).click();
    await expect(practice(page)).toBeVisible();
    await leave();
    await expect(practice(page)).toHaveCount(0);
  }
});

const HELP_PAGES = { "/dashboard": 5, "/clients": 4, "/credit?client=": 5, "/products": 3, "/reports": 4, "/profile": 3, "/contact": 2 };
for (const [name, viewport] of Object.entries({ telefono: { width: 390, height: 780 }, escritorio: { width: 1366, height: 768 } })) {
  test(`ayuda de cada página (${name}): cada duda señala algo de la pantalla y la respuesta se ve entera`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize(viewport);
    await signIn(page);
    const account = await accountOf(page, "Cliente Demo Seis");
    for (const [path, count] of Object.entries(HELP_PAGES)) {
      await page.goto(path.endsWith("=") ? account : path);
      await page.waitForLoadState("networkidle");
      const total = count - (path === "/dashboard" && name === "escritorio" ? 1 : 0);
      await openHelp(page);
      await expect(page.locator("[data-help]")).toHaveCount(total);
      for (let i = 0; i < total; i += 1) {
        const question = page.locator("[data-help]").nth(i);
        const id = await question.getAttribute("data-help");
        await question.click();
        await expect(answer(page), id).toHaveAttribute("data-status", "found");
        await expect(page.locator("[data-tour-card]"), id).toBeInViewport({ ratio: 1 });
        await expect(page.locator("[data-tour-spot]"), id).toBeInViewport();
        await page.locator("[data-tour-card]").getByRole("button", { name: "Otra duda" }).click();
      }
      await page.keyboard.press("Escape");
      await expect(page.locator("[data-page-help]")).toHaveCount(0);
    }
  });
}

test("la ayuda de Fiados no elige a nadie, y con un cliente abierto muestra cómo corregir un error", async ({ page }) => {
  await signIn(page);
  await page.goto("/credit");
  await openHelp(page);
  await page.locator("[data-help=credit-pago]").click();
  await expect(answer(page)).toContainText("Primero elige de quién es la cuenta.");
  await page.getByRole("button", { name: "Entendido" }).click();
  await expect(answer(page)).toHaveCount(0);
  expect(new URL(page.url()).search).toBe("");

  await page.goto(await accountOf(page, "Cliente Demo Dos"));
  await openHelp(page);
  await page.locator("[data-help=credit-fix]").click();
  await expect(answer(page)).toContainText("¿Te equivocaste al anotar?");
  await expect(page.locator("[data-tour=credit-fix]")).toHaveAttribute("open", "");
  await page.keyboard.press("Escape"); // vuelve a las dudas
  await page.keyboard.press("Escape");
  await expect(page.locator("[data-tour=tour-button]")).toBeFocused();
  await openHelp(page);
  await page.locator("[data-help=credit-pago]").click();
  await page.getByRole("button", { name: "Entendido" }).click();
  await expect(page.locator("form[data-tour=credit-payment]")).toBeVisible();
});

test("guardar mi libreta: baja un Excel cuya deuda es la del panel", async ({ page }) => {
  await signIn(page);
  const total = page.locator("[data-tour=dash-stats] .fiao-marker").first();
  await expect(total).toContainText("B/.");
  const owed = await total.innerText();
  await page.goto("/profile");
  const button = page.getByRole("button", { name: "Descargar mi libreta" });
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(file.suggestedFilename()).toMatch(/^fiao-libreta-\d{4}-\d\d-\d\d\.xlsx$/);
  if (process.env.SHOTS) await file.saveAs(`${process.env.SHOTS}/libreta.xlsx`);
  await expect(page.getByText(`Las deudas del archivo suman ${owed}`)).toBeVisible();
});

test("informes: el PDF y el Excel llevan quién debe, y un nombre en chino no los rompe", async ({ page }) => {
  await signIn(page);
  await page.goto("/credit?new=fiado");
  await page.getByRole("button", { name: "Nuevo cliente" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByPlaceholder("Ramón Batista").fill("陈美玲 Chen");
  await dialog.locator("button[type=submit]").click();
  await page.locator("#fiado-amount").fill("12.5");
  await form(page).locator("button[type=submit]").click();
  await expect(cardDebt(page)).toContainText("12.50");

  await page.goto("/reports");
  await page.getByRole("button", { name: "Este año" }).click();
  const download = async (name, pattern) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name }).click()]);
    expect(file.suggestedFilename()).toMatch(pattern);
    if (process.env.SHOTS) await file.saveAs(`${process.env.SHOTS}/${file.suggestedFilename()}`);
    return readFile(await file.path());
  };
  const pdf = (await download("Exportar PDF", /^fiao-informe-\d{4}-01-01-a-.*\.pdf$/)).toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf.match(/\/Subtype \/Image/g).length).toBeGreaterThanOrEqual(2); // el logo y el nombre que las letras del PDF no traen
  const excel = (await download("Exportar Excel", /^fiao-informe-.*\.xlsx$/)).toString("utf8");
  expect(excel).toContain('<sheet name="Quién te debe"');
  expect(excel).toContain("陈美玲 Chen");
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("cuenta clara: el detalle es opcional, no se guarda en el historial, y un pago deja constancia", async ({ page }) => {
  await page.context().route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  const logged = [];
  page.on("request", (r) => r.method() === "POST" && r.url().includes("/rest/v1/reminders") && logged.push(r.postDataJSON()));
  await signIn(page);
  await openCustomer(page, "Cliente Demo Dos");
  await page.locator("#fiado-amount").fill("7");
  await page.locator("#fiado-desc").fill("Arroz & café");
  await form(page).locator("button[type=submit]").click();
  await expect(form(page)).toContainText("Ahora debe");
  await expect(page.getByRole("button", { name: "Dar constancia al cliente" })).toHaveCount(0); // solo para pagos
  const owed = (await cardDebt(page).innerText()).match(/B\/\. [\d,.]+\d/)[0];

  await page.getByRole("button", { name: "Recordar por WhatsApp" }).click();
  const dialog = page.getByRole("dialog");
  const message = dialog.locator("[data-message]");
  await expect(message).toContainText(`tienes ${owed} pendiente`);
  await dialog.getByRole("switch", { name: "Incluir el detalle de la cuenta" }).click();
  await expect(message).toContainText("Arroz & café: + B/. 7.00");
  await expect(message).toContainText(`Total pendiente: ${owed}`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/detalle.png` });
  const [chat] = await Promise.all([page.waitForEvent("popup"), dialog.getByRole("button", { name: "Abrir en WhatsApp" }).click()]);
  expect(new URL(chat.url()).searchParams.get("text")).toContain("Arroz & café");
  await expect(dialog).toContainText("Abriste WhatsApp hoy");
  expect(logged).toHaveLength(1);
  expect(JSON.stringify(logged)).not.toContain("Arroz");
  await page.keyboard.press("Escape");

  await page.locator("[data-tour=credit-tab-pago]").click();
  await page.locator("#pay-amount").fill("2");
  const pay = page.locator("form[data-tour=credit-payment]");
  await pay.locator("button[type=submit]").click();
  await page.getByRole("button", { name: "Dar constancia al cliente" }).click();
  await expect(message).toContainText("recibimos tu pago de B/. 2.00");
  const left = (await cardDebt(page).innerText()).match(/B\/\. [\d,.]+\d/)[0];
  await expect(message).toContainText(`Te quedan ${left} por pagar`);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/constancia.png` });
  const [second] = await Promise.all([page.waitForEvent("popup"), dialog.getByRole("button", { name: "Abrir en WhatsApp" }).click()]);
  expect(second.url()).toContain("wa.me/507");
  await page.keyboard.press("Escape");
  expect(logged).toHaveLength(1); // la constancia no es un recordatorio de cobro

  // Con otro movimiento después, ese saldo ya no es el que dejó el pago
  await page.locator("[data-tour=credit-tab-fiado]").click();
  await page.locator("#fiado-amount").fill("1");
  await form(page).locator("button[type=submit]").click();
  await expect(form(page)).toContainText("Ahora debe");
  await page.locator("[data-tour=credit-tab-pago]").click();
  await expect(page.getByRole("button", { name: "Dar constancia al cliente" })).toHaveCount(0);
});

test("hoy toca cobrar: lo que vence hoy sale aparte de lo atrasado, y se ve a quién se le abrió WhatsApp", async ({ page }) => {
  await page.context().route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  await signIn(page);
  await openCustomer(page, "Cliente Demo Seis");
  await page.locator("#fiado-amount").fill("7");
  await page.locator("#fiado-due").fill(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Panama" }).format(new Date()));
  await form(page).locator("button[type=submit]").click();
  await expect(cardDebt(page)).toContainText("7.00");
  await page.getByRole("button", { name: "Recordar por WhatsApp" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Abrir en WhatsApp" }).click();
  await expect(page.getByRole("dialog")).toContainText("Abriste WhatsApp hoy");

  await page.goto("/dashboard");
  const panel = page.locator("[data-tour=dash-collect]");
  await expect(panel.getByRole("heading", { name: "Hoy toca cobrar" })).toBeVisible();
  await expect(panel.getByRole("heading", { name: /^Atrasados/ })).toBeVisible();
  const today = panel.locator("div", { has: page.getByRole("heading", { name: /^Vence hoy/ }) }).last();
  await expect(today.getByRole("listitem")).toHaveCount(1);
  await expect(today).toContainText("Cliente Demo Seis");
  await expect(today).toContainText("Abriste WhatsApp hoy");
  if (process.env.SHOTS) await panel.screenshot({ path: `${process.env.SHOTS}/panel.png` });
});

test("hoy toca cobrar: con la app abierta al cambiar el día, lo de hoy pasa a atrasado; y otra cuenta no ve esos recordatorios", async ({ page }) => {
  await page.clock.install();
  await page.context().route("https://wa.me/**", (route) => route.fulfill({ body: "WhatsApp" }));
  await signIn(page);
  await openCustomer(page, "Cliente Demo Seis");
  await page.locator("#fiado-amount").fill("7");
  await page.locator("#fiado-due").fill(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Panama" }).format(new Date()));
  await form(page).locator("button[type=submit]").click();
  await expect(cardDebt(page)).toContainText("7.00");
  await page.getByRole("button", { name: "Recordar por WhatsApp" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Abrir en WhatsApp" }).click();
  await expect(page.getByRole("dialog")).toContainText("Abriste WhatsApp hoy");
  await page.goto("/dashboard");
  const panel = page.locator("[data-tour=dash-collect]");
  await expect(panel.getByRole("heading", { name: /^Vence hoy/ })).toBeVisible();
  await page.clock.fastForward("24:00:00");
  await expect(panel.getByRole("heading", { name: /^Vence hoy/ })).toHaveCount(0);
  await expect(panel.getByRole("heading", { name: /^Atrasados/ })).toContainText("5");

  await page.goto("/profile");
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("**/login");
  await signIn(page);
  await expect(panel).toContainText("Cliente Demo Uno");
  await expect(panel).not.toContainText("Abriste WhatsApp");
});

test("anotar a alguien nuevo sin salir de Fiados; si ya existe, se pregunta", async ({ page }) => {
  await signIn(page);
  await page.goto("/credit?new=fiado");
  const picker = page.locator("[data-tour=credit-customer]");
  const search = picker.locator("input[type=search]");
  const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });

  await search.fill("cliente demo uno");
  await picker.getByRole("button", { name: "Crear a cliente demo uno" }).click();
  await dialog.getByRole("button", { name: "Agregar cliente" }).click();
  await expect(dialog.getByRole("alert")).toContainText("Ya tienes a Cliente Demo Uno, que debe B/.");
  await dialog.getByRole("button", { name: "Es la misma persona" }).click();
  await expect(cardDebt(page)).toContainText("Cliente Demo Uno");

  await page.goto("/credit?new=fiado");
  await search.fill("6999-0001");
  await picker.getByRole("button", { name: "Nuevo cliente" }).click();
  await expect(dialog.getByPlaceholder("6123-4567")).toHaveValue("6999-0001");
  await page.keyboard.press("Escape");

  await search.fill("María Nueva");
  await picker.getByRole("button", { name: "Crear a María Nueva" }).click();
  await dialog.getByRole("button", { name: "Agregar cliente" }).dblclick();
  await expect(cardDebt(page)).toContainText("María Nueva");
  await page.locator("#fiado-amount").fill("3");
  await form(page).locator("button[type=submit]").click();
  await expect(cardDebt(page)).toContainText("3.00");

  await page.goto("/credit?new=pago"); // para cobrar no se crea a nadie
  await expect(picker.getByRole("button", { name: /María Nueva/ })).toBeVisible();
  await expect(picker.getByRole("button", { name: /Nuevo cliente|Crear a/ })).toHaveCount(0);
});

test("en la venta se crea al cliente sin perder el carrito; con el nombre repetido se puede crear otro", async ({ page }) => {
  await signIn(page);
  await page.goto("/products");
  await page.locator("[data-tour=products-tab-fiado]").click();
  await page.getByRole("button", { name: "Añadir una unidad de Arroz demo" }).dblclick();
  const who = page.locator("#sale-customer");
  await who.locator("input[type=search]").fill("Cliente Demo Seis");
  await who.getByRole("button", { name: "Crear a Cliente Demo Seis" }).click();
  const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });
  await dialog.getByRole("button", { name: "Agregar cliente" }).dblclick(); // el segundo toque no puede saltarse el aviso
  await expect(dialog.getByRole("alert")).toContainText("sin deuda");
  await dialog.getByPlaceholder("Ramón Batista").press("Enter");
  await page.waitForTimeout(700);
  await expect(dialog.getByRole("alert")).toContainText("sin deuda");
  await dialog.getByRole("button", { name: "Es otra persona: crear" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(who).toContainText("Cliente Demo Seis");
  const ticket = page.locator("form", { hasText: "Total" });
  await expect(ticket).toContainText("B/. 2.50");
  await who.getByRole("button", { name: "Cambiar cliente" }).click();
  await expect(ticket).toContainText("B/. 2.50");
});

test("el primer cliente se crea desde Fiados y se abre su cuenta", async ({ page }) => {
  await signIn(page, "vacio");
  await page.goto("/credit");
  await page.locator("[data-tour=credit-empty]").getByRole("button", { name: "Nuevo cliente" }).click();
  const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });
  await dialog.getByPlaceholder("Ramón Batista").fill("Primera Clienta");
  await dialog.getByRole("button", { name: "Agregar cliente" }).click();
  await expect(cardDebt(page)).toContainText("Primera Clienta");
  await expect(dialog).toHaveCount(0);
});

test("venta fiada: descuenta existencias y suma a la deuda", async ({ page }) => {
  await signIn(page);
  await page.goto("/products");
  await page.locator("[data-tour=products-tab-fiado]").click();
  const who = page.locator("#sale-customer");
  await expect(who.getByRole("button", { name: "Cambiar cliente" })).toHaveCount(0); // nadie elegido por adelantado
  // Dos toques antes de que la pantalla se redibuje, como en un teléfono cargado: cuentan los dos.
  await page.getByRole("button", { name: "Añadir una unidad de Arroz demo" }).evaluate((b) => { b.click(); b.click(); });
  await who.locator("input[type=search]").fill("demo seis");
  await who.getByRole("button", { name: /^(?!Crear).*Cliente Demo Seis/ }).click();
  await expect(who).toContainText("Debe ahora B/. 0.00");
  await page.locator("form button[type=submit]").click();
  await expect(page.locator("[data-tour=products-content]")).toContainText("38 lb");
  await openCustomer(page, "Cliente Demo Seis");
  await expect(cardDebt(page)).toContainText("2.50");
});

test.describe("con fallos de red", () => {
  test.use({ failOnConsoleError: false });

  test("si se pierde la respuesta, el fiado se guarda una sola vez", async ({ page }) => {
    await signIn(page);
    await openCustomer(page, "Cliente Demo Seis");

    // 1. El servidor guarda pero su respuesta no llega: la app lo comprueba y lo da por registrado.
    await fail({ match: `POST ${CREDIT}`, action: "lose-response", times: -1 });
    await page.locator("#fiado-amount").fill("5");
    await form(page).locator("button[type=submit]").click();
    await expect(cardDebt(page)).toContainText("5.00");

    // 2. Tampoco se puede comprobar: se avisa, no se borra lo escrito y repetir no lo duplica.
    await fail({ match: `POST ${CREDIT}`, action: "lose-response", times: -1 }, { match: `GET ${CREDIT}.*[?&]id=eq`, action: "drop", times: -1 });
    await page.locator("#fiado-amount").fill("7");
    await form(page).locator("button[type=submit]").click();
    await expect(form(page).getByRole("alert")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("#fiado-amount")).toHaveValue("7");
    await fail();
    await form(page).locator("button[type=submit]").click();
    await expect(page.locator("#fiado-amount")).toHaveValue("");

    await page.reload(); // la cuenta abierta va en la dirección: recargar no la pierde
    await expect(history(page).locator("li")).toHaveCount(2);
    await expect(cardDebt(page)).toContainText("12.00");
  });

  test("si no se pueden leer los recordatorios, el panel lo dice y las cuentas se ven igual", async ({ page }) => {
    await fail({ match: "GET /rest/v1/reminders", action: "status", status: 500, times: -1 });
    await signIn(page);
    const panel = page.locator("[data-tour=dash-collect]");
    await expect(panel).toContainText("No pudimos ver a quién ya le recordaste.");
    await expect(panel).toContainText("Cliente Demo Uno");
  });

  test("cliente nuevo: si se pierde la respuesta o no se puede releer, reintentar no lo duplica", async ({ page }) => {
    await signIn(page);
    await page.goto("/credit?new=fiado");
    const picker = page.locator("[data-tour=credit-customer]");
    const dialog = page.getByRole("dialog", { name: "Nuevo cliente" });
    await picker.locator("input[type=search]").fill("Rita Nueva");
    await picker.getByRole("button", { name: "Crear a Rita Nueva" }).click();

    // El servidor lo guarda, pero ni la respuesta ni las lecturas siguientes llegan
    await fail({ match: "POST /rest/v1/clients", action: "lose-response", times: -1 }, { match: "GET /rest/v1/clients", action: "drop", times: -1 });
    await dialog.getByRole("button", { name: "Agregar cliente" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
    await fail();
    await dialog.locator("button[type=submit]").click();
    await expect(cardDebt(page)).toContainText("Rita Nueva");

    // Se guarda bien y solo falla la relectura
    await page.goto("/credit?new=fiado");
    await picker.locator("input[type=search]").fill("Sara Nueva");
    await picker.getByRole("button", { name: "Crear a Sara Nueva" }).click();
    await fail({ match: "GET /rest/v1/clients", action: "status", status: 500, times: -1 });
    await dialog.getByRole("button", { name: "Agregar cliente" }).click();
    await expect(dialog.getByRole("alert")).toContainText("quedó guardado");
    await fail();
    await dialog.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(cardDebt(page)).toContainText("Sara Nueva");

    await page.goto("/clients");
    await expect(page.locator("[data-tour=clients-table]").getByRole("link", { name: "Rita Nueva" })).toHaveCount(1);
    await expect(page.locator("[data-tour=clients-table]").getByRole("link", { name: "Sara Nueva" })).toHaveCount(1);
  });

  test("si la cuenta no se puede leer, el detalle no sale y el total sigue disponible", async ({ page }) => {
    await signIn(page);
    await page.goto("/clients");
    const panel = page.locator("[data-tour=clients-reminder]");
    await expect(panel.locator("[data-message]")).toContainText("te recordamos");
    await fail({ match: "GET /rest/v1/credit_entries", action: "status", status: 500, times: -1 });
    await panel.getByRole("switch").click();
    await expect(panel).toContainText("No pudimos preparar el detalle");
    await expect(panel.locator("[data-message]")).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "Abrir en WhatsApp" })).toBeDisabled();
    await panel.getByRole("switch").click();
    await expect(panel.locator("[data-message]")).toContainText("te recordamos");
  });

  test("la libreta no se descarga si una parte no se pudo leer", async ({ page }) => {
    await signIn(page);
    await page.goto("/profile");
    const button = page.getByRole("button", { name: "Descargar mi libreta" });
    await button.waitFor();
    const files = [];
    page.on("download", (file) => files.push(file));
    await fail({ match: "GET /rest/v1/products", action: "status", status: 500, times: -1 });
    await button.click();
    await expect(page.locator("section").filter({ has: button }).getByRole("alert")).toBeVisible({ timeout: 20_000 });
    expect(files).toEqual([]);
  });

  test("un fallo del servidor no muestra una lista vacía ni cierra la sesión", async ({ page }) => {
    await signIn(page);
    await fail({ match: "GET /rest/v1/client", action: "status", status: 500, times: -1 });
    await page.goto("/clients");
    await expect(page.getByRole("button", { name: "Intentar de nuevo" })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText("Aún no tienes clientes")).toHaveCount(0);
    await fail();
    await page.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(page.locator("[data-tour=clients-main]")).toContainText("Cliente Demo Uno");

    await fail({ match: "GET /rest/v1/profiles", action: "status", status: 500, times: -1 });
    await page.reload();
    await expect(page.getByRole("heading", { name: "No pudimos abrir tu cuenta" })).toBeVisible({ timeout: 20_000 });
    await fail();
    await page.getByRole("button", { name: "Intentar de nuevo" }).click();
    await expect(page.locator("[data-tour=clients-main]")).toContainText("Cliente Demo Uno");
  });
});

test("una pantalla privada pide iniciar sesión y luego vuelve a ella", async ({ page }) => {
  const email = await signIn(page);
  await page.goto("/profile");
  await page.evaluate(() => localStorage.clear());
  await page.goto("/reports?period=all");
  await page.waitForURL("**/login**");
  await page.locator("input[type=email]").fill(email);
  await page.locator("input[type=password]").fill("demo-pass-123");
  await page.locator("form button[type=submit]").click();
  await page.waitForURL("**/reports?period=all");
});

test("las ventanas atrapan el foco, se cierran con Esc y lo devuelven", async ({ page }) => {
  await signIn(page);
  await page.goto("/clients");
  const opener = page.locator("[data-tour=clients-new]");
  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  for (let i = 0; i < 12; i += 1) await page.keyboard.press("Tab");
  expect(await page.evaluate(() => Boolean(document.activeElement?.closest("[role=dialog]")))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(opener).toBeFocused();
});

test("el primer Tab ofrece saltar el menú e ir al contenido", async ({ page }) => {
  await signIn(page);
  await page.goto("/reports");
  await expect(page.getByRole("table", { name: "Actividad de fiados y pagos" })).toBeAttached(); // el gráfico, en texto
  await page.keyboard.press("Tab");
  const skip = page.getByRole("button", { name: "Saltar al contenido" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});

test("un enlace directo a una sección de la portada baja hasta ella, y con sesión el pie no lleva a secciones que no existen", async ({ page }) => {
  await page.goto("/#preguntas");
  await expect(page.locator("#preguntas")).toBeInViewport();
  await signIn(page);
  await expect(page.locator('footer a[href="/contact"]')).toBeVisible(); // la pantalla ya cargó
  const links = await page.locator("footer a").evaluateAll((all) => all.map((a) => a.getAttribute("href")));
  expect(links.filter((href) => href.includes("#") || href.startsWith("/login"))).toEqual([]);
});

test("el panel lateral del acceso web muestra el texto chino regional correcto", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/login");
  const selector = page.locator('[data-testid="language-select"]:visible').first();
  const heading = page.locator(".auth-sidebar-heading");
  const description = page.locator(".auth-sidebar-copy");
  const highlights = page.locator(".auth-sidebar-highlights li");
  const cases = [
    {
      locale: "zh-Hans",
      heading: "账目清楚，经营有序。",
      description: "登录 FIA'O，在同一个地方管理客户、赊账、收款和库存。",
      highlights: ["客户与赊账一目了然", "库存与销售尽在掌握", "经营报表清晰明了"],
    },
    {
      locale: "zh-Hant-TW",
      heading: "帳目清楚，營運有序。",
      description: "登入 FIA'O，在同一處管理客戶、賒帳、收款和庫存。",
      highlights: ["客戶與賒帳一目了然", "庫存與銷售盡在掌握", "營運報表清楚明瞭"],
    },
  ];

  await expect(heading).toBeVisible();
  await expect(highlights).toHaveCount(3);
  for (const item of cases) {
    await selector.selectOption(item.locale);
    await expect(page.locator("html")).toHaveAttribute("lang", item.locale);
    await expect(heading).toHaveText(item.heading);
    await expect(description).toHaveText(item.description);
    await expect(highlights).toHaveText(item.highlights);
  }
});

test("en inglés no quedan textos en español en las pantallas internas", async ({ page }) => {
  await signIn(page);
  const languageSelect = page.locator('[data-testid="language-select"]:visible').first();
  await languageSelect.selectOption("en");
  await expect(languageSelect).toHaveValue("en");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  for (const path of ["/dashboard", "/clients", "/credit", "/products", "/reports", "/profile", "/contact"]) {
    await page.goto(path);
    await page.locator("main h1").first().waitFor();
    await page.waitForLoadState("networkidle").catch(() => {});
    const text = await page.locator("main").innerText();
    expect(text, path).not.toMatch(/[¿¡]|\b(Guardar|Clientes|Deuda|Vence|Buscar|Registrar|Cargando|Pendiente|Vencido)\b/);
  }
});

test("chino simplificado y tradicional se mantienen al navegar por las pantallas internas", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await signIn(page);

  const paths = ["/dashboard", "/clients", "/credit", "/products", "/reports", "/profile", "/contact"];
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    const selector = page.locator('[data-testid="language-select"]:visible').first();
    await selector.selectOption(language);
    await expect(selector).toHaveValue(language);
    await expect(page.locator("html")).toHaveAttribute("lang", language);

    for (const path of paths) {
      await page.goto(path);
      const heading = (["/dashboard", "/profile"].includes(path) ? page.locator("main h2") : page.locator("main h1")).first();
      await heading.waitFor();
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      expect(await heading.innerText(), language + " " + path).toMatch(/\p{Script=Han}/u);
      await expect(page.locator('[data-testid="language-select"]:visible').first()).toHaveValue(language);

      const navigation = page.locator('[data-tour="nav-links"]');
      await expect(navigation).toBeVisible();
      expect(await navigation.innerText(), language + " " + path).toMatch(/\p{Script=Han}/u);
    }
  }
});

test("la navegación web móvil en chino no se sale de pantalla ni recorta opciones", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page);

  for (const width of [320, 360]) {
    await page.setViewportSize({ width, height: 800 });
    for (const language of ["zh-Hans", "zh-Hant-TW"]) {
      const selector = page.locator('[data-testid="language-select"]:visible').first();
      await selector.selectOption(language);
      await page.goto("/clients");
      await expect(page.locator("html")).toHaveAttribute("lang", language);

      const visibleSelector = page.locator('header [data-testid="language-select"]:visible').first();
      const selectBox = await visibleSelector.boundingBox();
      expect(selectBox, language).not.toBeNull();
      expect(selectBox.x, language).toBeGreaterThanOrEqual(0);
      expect(selectBox.x + selectBox.width, language).toBeLessThanOrEqual(width + 1);

      const menuButton = page.locator('button[data-tour="nav-menu"]');
      const menuButtonBox = await menuButton.boundingBox();
      const menuButtonLabel = width + "px " + language + ": botón de menú";
      expect(menuButtonBox, menuButtonLabel).not.toBeNull();
      expect(menuButtonBox.x, menuButtonLabel).toBeGreaterThanOrEqual(0);
      expect(menuButtonBox.x + menuButtonBox.width, menuButtonLabel).toBeLessThanOrEqual(width + 1);
      await menuButton.click();
      for (const path of ["/credit", "/products", "/clients", "/reports", "/contact", "/profile"]) {
        const link = page.locator(`header a[href="${path}"]:visible`).last();
        await expect(link, `${width}px ${language} ${path}`).toBeVisible();
        const box = await link.boundingBox();
        const dimensions = await link.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
        expect(box, `${width}px ${language} ${path}`).not.toBeNull();
        expect(box.x, `${width}px ${language} ${path}`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${width}px ${language} ${path}`).toBeLessThanOrEqual(width + 1);
        expect(dimensions.scrollWidth, `${width}px ${language} ${path}`).toBeLessThanOrEqual(dimensions.clientWidth + 1);
      }

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${width}px ${language}: desbordamiento horizontal`).toBeLessThanOrEqual(0);
    }
  }
});

test("la portada muestra provincias en chino, conserva valores y evita recortar el nombre más largo", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  const language = page.locator('[data-testid="language-select"]:visible').first();
  const provinces = page.locator('[data-testid="store-province"]');
  for (const locale of ["zh-Hans", "zh-Hant-TW"]) {
    await language.selectOption(locale);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    const options = await provinces.locator("option").evaluateAll((items) =>
      items.filter((item) => item.value).map((item) => ({ value: item.value, label: item.textContent.trim() })),
    );
    expect(options).toHaveLength(13);
    expect(options.every((item) => /\p{Script=Han}/u.test(item.label))).toBe(true);
    const chiriqui = options.find((item) => item.value === "Chiriquí");
    expect(chiriqui.label).toBe("奇里基省");

    await provinces.selectOption("Ngäbe-Buglé");
    await expect(provinces).toHaveValue("Ngäbe-Buglé");
    const width = await provinces.evaluate((element) => {
      const style = getComputedStyle(element);
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");
      context.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const textWidth = context.measureText(element.selectedOptions[0].textContent).width;
      const availableWidth = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      return { textWidth, availableWidth };
    });
    expect(width.textWidth, `${locale}: texto seleccionado de provincia`).toBeLessThanOrEqual(width.availableWidth);
  }
});

test("desde el panel, anotar un fiado o un pago pregunta primero de quién es", async ({ page }) => {
  await signIn(page);
  await page.getByRole("link", { name: "Anotar fiado" }).click();
  await expect(page.getByRole("heading", { name: "¿Quién se lo lleva?" })).toBeVisible();
  await expect(page.locator("#fiado-amount")).toHaveCount(0); // sin cliente no hay dónde escribir un monto

  await page.goto("/credit?new=pago");
  await page.locator("section").filter({ hasText: "¿Quién paga?" }).locator("[data-tour=credit-pick]").first().click();
  await expect(page.locator("#pay-amount")).toBeVisible(); // se abre el formulario que se pidió
  await expect(page.locator("#fiado-amount")).toBeHidden();
  await page.goBack();
  await expect(page.getByRole("heading", { name: "¿Quién paga?" })).toBeVisible();
});

test("de la lista de clientes se abre su cuenta, y desde ella se le recuerda y se le edita", async ({ page }) => {
  await signIn(page);
  await page.goto("/clients");
  await page.getByRole("link", { name: "Cliente Demo Dos" }).click();
  await expect(cardDebt(page)).toContainText("Cliente Demo Dos");
  await expect(history(page).locator("li").first()).toBeVisible();
  await page.getByRole("button", { name: "Recordar por WhatsApp" }).click();
  await expect(page.getByRole("dialog")).toContainText("te recordamos que tienes");
  await page.keyboard.press("Escape");
  await page.locator("[data-tour=credit-card]").getByRole("button", { name: "Editar" }).click();
  await expect(page.getByRole("dialog").locator("input").first()).toHaveValue("Cliente Demo Dos");
});

test("la libreta de la portada y su teléfono muestran las mismas cuentas", async ({ page }) => {
  await page.goto("/");
  const balance = page.locator("#inicio [role=status] .fiao-marker");
  const total = page.locator(".fiao-phone .fiao-marker");
  await expect(balance).toHaveText("B/. 10.15");
  await expect(total).toHaveText("B/. 102.55");
  await page.getByRole("button", { name: "Arroz", exact: true }).click();
  await page.getByRole("button", { name: "Abono", exact: true }).click();
  await expect(balance).toHaveText("B/. 8.90");
  await expect(total).toHaveText("B/. 101.30");
  await page.getByRole("button", { name: "Empezar de nuevo" }).click();
  await expect(balance).toHaveText("B/. 10.15");
});

test.describe("botones de acceso", () => {
  test.use({ failOnConsoleError: false });
  const social = (page) => page.locator("button.oauth-provider-button");

  test("solo sale Google aunque el servidor ofrezca Facebook, y el formulario no salta al llegar la respuesta", async ({ page }) => {
    await fail({ match: "/auth/v1/settings", action: "wait", ms: 1200, times: 1 });
    await page.goto("/login");
    const email = page.locator("input[type=email]");
    const before = await email.boundingBox();
    await expect(social(page)).toHaveText([/Google/]);
    expect((await email.boundingBox()).y).toBe(before.y);
  });

  test("si no se pueden averiguar, el correo funciona y se puede reintentar", async ({ page }) => {
    await fail({ match: "/auth/v1/settings", action: "drop", times: -1 });
    await page.goto("/login");
    const retry = page.getByRole("button", { name: "Intentar de nuevo" });
    await expect(retry).toBeVisible();
    await expect(social(page)).toHaveCount(0);
    await fail();
    await retry.click();
    await expect(social(page)).toHaveCount(1);
    // Con una respuesta ya conocida, un fallo posterior no quita los botones.
    await fail({ match: "/auth/v1/settings", action: "status", status: 500, times: -1 });
    await page.reload();
    await expect(social(page)).toHaveCount(1);
  });
});

test("la tienda escrita en el mapa de la portada ya está puesta al configurar la cuenta", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("#tu-tienda");
  const map = section.locator("[data-panama-map]");
  await section.getByLabel("Nombre de tu tienda").fill("Minisúper La Prueba");
  await expect(map).toContainText("Minisúper La Prueba");
  // Tocar el mapa elige la provincia más cercana: el centro del mapa queda junto a la capital de Coclé
  await map.click();
  await expect(section.getByLabel("Provincia o comarca")).toHaveValue("Coclé");

  await signIn(page, "nuevo");
  await expect(page.locator("input[name=store_name]")).toHaveValue("Minisúper La Prueba");
  await expect(page.locator("input[name=province]")).toHaveValue("Coclé");

  await page.locator("input[name=full_name]").fill("Persona Prueba");
  await page.locator("form button[type=submit]").click();
  await page.waitForURL("**/dashboard");
  expect(await page.evaluate(() => sessionStorage.getItem("fiao:store-draft"))).toBeNull();
});

test("el enlace para cambiar la contraseña abre el formulario aunque Supabase lo deje en la portada", async ({ page }) => {
  await signIn(page);
  await page.waitForLoadState("networkidle"); // el panel apunta en la cuenta que ya vio el recorrido: borrarle la sesión a medias da un error ajeno a la prueba
  const session = await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => /^sb-.*-auth-token$/.test(k));
    const saved = JSON.parse(localStorage.getItem(key));
    localStorage.clear();
    return saved;
  });
  const link = new URLSearchParams({
    access_token: session.access_token, refresh_token: session.refresh_token, expires_in: "3600", token_type: "bearer", type: "recovery",
  });
  await page.goto("about:blank");
  await page.goto(`/#${link}`);
  await expect(page).toHaveURL(/\/reset-password/);
  const fields = page.locator("input[type=password]");
  await expect(fields).toHaveCount(2);
  await expect(page).not.toHaveURL(/access_token/);
  await fields.nth(0).fill("Clave-nueva-2026");
  await fields.nth(1).fill("Clave-nueva-2026");
  await page.locator("form button[type=submit]").click();
  await page.waitForURL(/\/(login|dashboard)$/);

  // Caducado: explica qué pasó y ofrece pedir otro
  await page.goto("about:blank");
  await page.goto("/#error=access_denied&error_code=otp_expired&error_description=x");
  await expect(page).toHaveURL(/\/reset-password/);
  await expect(page.locator("a[href$='/forgot-password']")).toBeVisible();
  await expect(page.locator("input[type=password]")).toHaveCount(0);
});

test.describe("enlaces de contraseña que no valen", () => {
  test.use({ failOnConsoleError: false }); // el servidor rechaza el token falso con un 401

  test("con otra cuenta abierta, un enlace falso, inválido o caducado nunca da el formulario", async ({ page }) => {
    await signIn(page);
    const bad = new URLSearchParams({ access_token: "a.b.c", refresh_token: "x", expires_in: "3600", token_type: "bearer", type: "recovery" });
    for (const hash of [bad, "error=access_denied&error_code=otp_expired&error_description=x"]) {
      await page.evaluate(() => sessionStorage.setItem("fiao:recovery", "1"));
      await page.goto("about:blank");
      await page.goto(`/reset-password#${hash}`);
      await expect(page.locator("a[href$='/forgot-password']")).toBeVisible();
      await expect(page.locator("input[type=password]")).toHaveCount(0);
    }
    await page.goto("about:blank");
    await page.goto("/reset-password#type=recovery");
    await expect(page.locator("a[href$='/forgot-password']")).toBeVisible();
    await expect(page.locator("input[type=password]")).toHaveCount(0);
  });
});

test("al saldar una cuenta sale el sello «Al día», y el fiado queda como pagado sin tacharse", async ({ page }) => {
  await signIn(page);
  await page.goto("/credit?new=fiado");
  await page.locator("[data-tour=credit-pick]").filter({ hasText: "Cliente Demo Seis" }).click();
  await expect(page.locator("form[data-tour=credit-new]")).toBeVisible();
  await expect(page.locator(".fiao-stamp")).toHaveCount(0); // sin movimientos no hay nada que sellar
  await page.locator("#fiado-amount").fill("7");
  await page.locator("form[data-tour=credit-new] button[type=submit]").click();
  await expect(page.locator("[data-tour=credit-history] li")).toHaveCount(1);
  await expect(page.locator(".fiao-stamp")).toHaveCount(0);
  await page.locator("[data-tour=credit-tab-pago]").click();
  await page.locator("#pay-amount").fill("7");
  await page.locator("form[data-tour=credit-payment] button[type=submit]").click();
  await expect(page.locator(".fiao-stamp-in")).toHaveText("Al día");
  const row = page.locator("[data-tour=credit-history] li").last();
  await expect(row).toContainText("Pagado");
  expect(await row.evaluate((li) => [...li.querySelectorAll("*")].some((n) => getComputedStyle(n).textDecorationLine.includes("line-through")))).toBe(false);
});

test("las pantallas internas chinas no producen desbordamiento horizontal en móvil", async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 320, height: 800 });
  await signIn(page);
  const paths = ["/dashboard", "/clients", "/credit", "/products", "/reports", "/profile", "/contact"];
  const selector = page.locator('[data-testid="language-select"]:visible').first();
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    await selector.selectOption(language);
    for (const path of paths) {
      await page.goto(path);
      await page.locator("main h1, main h2").first().waitFor();
      await page.waitForLoadState("networkidle").catch(() => {});
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      const dimensions = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
      expect(dimensions.scroll, language + " " + path + ": ancho de documento").toBeLessThanOrEqual(dimensions.width);
    }
  }
});
