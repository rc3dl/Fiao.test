// Sesión y escrituras de la WEB: qué pasa cuando la red falla, se pierde una respuesta o la cuenta ya no vale.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { startApp } from "./support/app.mjs";

const app = await startApp({ native: false });
after(() => app.stop());
const { authClient } = await app.load("api/authClient");
const { readStoredSession } = await app.load("lib/network");
const clients = await app.load("api/clientsApi");
const products = await app.load("api/productsApi");
const credit = await app.load("api/creditApi");
const { UNCONFIRMED_MESSAGE, OFFLINE_MESSAGE, SERVER_MESSAGE } = await app.load("lib/apiError");

let user = 0;
let email;
beforeEach(async () => {
  app.fail();
  navigator.onLine = true;
  localStorage.clear();
  email = `tienda${(user += 1)}@test`;
  await app.addUser(email);
  await app.signIn(email);
});
const count = async (table) => Number((await app.rows(`select count(*) as n from public.${table} where owner_id = $1`, [readStoredSession().user.id]))[0].n);
const newClient = async (name = "Ana") => {
  await clients.addClient({ name, credit_limit: "100" });
  return (await clients.fetchClients()).find((c) => c.name === name);
};

test("un fallo del servidor o de la red no cierra la sesión", async () => {
  for (const fault of [{ match: "GET /auth/v1/user", action: "status", status: 500, times: -1 }, { match: "/auth/v1/user", action: "drop", times: -1 }]) {
    app.fail(fault);
    await authClient.me().catch(() => {});
    assert.ok(readStoredSession(), `se perdió la sesión con ${fault.action}`);
  }
  app.fail();
  assert.equal((await authClient.me()).email, email);
});

test("credenciales incorrectas: mensaje traducible y sin detalles técnicos", async () => {
  await assert.rejects(authClient.loginViaEmailPassword(email, "otra"), { message: "Wrong email or password." });
});

test("si la sesión no se pudo renovar, una lectura falla: nunca parece que el comercio no tiene datos", async () => {
  // Es lo que hace supabase-js cuando no consigue renovar el token: consulta con la clave pública, y RLS responde [].
  const { createSupabaseFetch } = await app.load("lib/supabaseFetch");
  const sent = [];
  const request = createSupabaseFetch({ anonKey: "anon", hasStoredSession: () => true, fetchImpl: async (url) => (sent.push(url), new Response("[]")) });
  const headers = { Authorization: "Bearer anon" };
  await assert.rejects(request("https://x.test/rest/v1/clients?select=*", { headers }), TypeError);
  assert.equal(sent.length, 0);
  await request("https://x.test/rest/v1/app_releases?select=*", { headers }); // lo único público
  await request("https://x.test/rest/v1/clients", { headers: { Authorization: "Bearer token-real" } });
  assert.equal(sent.length, 2);
});

test("una petición que no responde se corta", async () => {
  const { createSupabaseFetch } = await app.load("lib/supabaseFetch");
  const hang = (_, { signal }) => new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  const request = createSupabaseFetch({ anonKey: "anon", hasStoredSession: () => false, fetchImpl: hang, timeoutMs: 20 });
  await assert.rejects(request("https://x.test/auth/v1/user"), /timed out/);
});

test("alta con respuesta perdida: se avisa que no se confirmó y repetir no duplica", async () => {
  const request_id = randomUUID();
  const save = () => clients.addClient({ name: "Beto", credit_limit: "", request_id });
  app.fail({ match: "/rest/v1/clients", action: "lose-response", times: 2 }); // también se pierde la comprobación
  await assert.rejects(save(), { message: UNCONFIRMED_MESSAGE });
  app.fail();
  await save();
  assert.equal(await count("clients"), 1);
});

test("sin conexión se dice que no salió, no que quizá se guardó", async () => {
  navigator.onLine = false;
  app.fail({ match: "/rest/v1/", action: "drop", times: -1 });
  await assert.rejects(clients.addClient({ name: "Beto", request_id: randomUUID() }), { message: OFFLINE_MESSAGE });
});

test("fiado y pago con respuesta perdida: el reintento con la misma clave deja un solo movimiento", async () => {
  const client = await newClient();
  for (const [register, table] of [[credit.addFiado, "fiado"], [credit.addPayment, "pago"]]) {
    const request_id = randomUUID();
    const values = { client_id: client.id, amount: 40, description: "Prueba", request_id };
    app.fail({ match: "POST /rest/v1/credit_entries", action: "lose-response", times: 1 });
    await register(values).catch(() => {});
    app.fail();
    await register(values);
    const [{ n }] = await app.rows("select count(*) as n from public.credit_entries where client_id = $1 and kind = $2", [client.id, table]);
    assert.equal(Number(n), 1, table);
  }
  assert.equal((await clients.fetchClients())[0].balance, 0);
});

test("venta con respuesta perdida: una sola venta y el inventario baja una vez", async () => {
  const client = await newClient();
  await products.addProduct({ name: "Arroz", price: "2.50", stock: "10", unit: "unit", min_stock: "1" });
  const [product] = await products.fetchProducts();
  const sale = { client_id: client.id, items: [{ product_id: product.id, quantity: 2 }], request_id: randomUUID() };
  app.fail({ match: "rpc/register_fiado_sale", action: "lose-response", times: 1 });
  await assert.rejects(products.registerFiadoSale(sale), { message: UNCONFIRMED_MESSAGE });
  await products.registerFiadoSale(sale);
  assert.equal(await count("credit_entries"), 1);
  assert.equal(Number((await products.fetchProducts())[0].stock), 8);
});

test("editar solo envía lo que cambió: no pisa el inventario que se movió mientras tanto", async () => {
  await products.addProduct({ name: "Leche", price: "2", stock: "10", unit: "unit", min_stock: "1" });
  const [opened] = await products.fetchProducts();
  await app.rows("update public.products set stock = 7 where id = $1", [opened.id]);
  await products.editProduct(opened, { ...opened, price: "2.25" });
  const [row] = await app.rows("select price, stock from public.products where id = $1", [opened.id]);
  assert.deepEqual([Number(row.price), Number(row.stock)], [2.25, 7]);

  const before = app.calls("PATCH /rest/v1/products").length;
  await products.editProduct({ ...opened, price: 2.25, stock: 7 }, { ...opened, price: "2.25", stock: "7" });
  assert.equal(app.calls("PATCH /rest/v1/products").length, before, "sin cambios no se escribe");
});

test("las reglas del servidor llegan tal cual; un 5xx no se muestra en crudo", async () => {
  const client = await newClient();
  await assert.rejects(credit.addFiado({ client_id: client.id, amount: 100.01, request_id: randomUUID() }), /Blocked/);
  app.fail({ match: "GET /rest/v1/", action: "status", status: 503, times: -1 });
  await assert.rejects(clients.fetchClients(), { message: SERVER_MESSAGE });
});

test("cerrar sesión funciona aunque el servidor no responda", async () => {
  app.fail({ match: "/auth/v1/logout", action: "drop", times: -1 });
  await authClient.logout();
  assert.equal(readStoredSession(), null);
});
