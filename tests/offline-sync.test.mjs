// La cola offline de Android de punta a punta: código real de src/ + SQL real, con cortes de red y dos equipos.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { as } from "./support/localDb.mjs";
import { startApp, until } from "./support/app.mjs";

const app = await startApp({ native: true });
after(() => app.stop());
const offline = await app.load("offline");
const { authClient } = await app.load("api/authClient");
const { readStoredSession } = await app.load("lib/network");
const clients = await app.load("api/clientsApi");
const credit = await app.load("api/creditApi");
const products = await app.load("api/productsApi");

let user = 0;
let owner;
let email;
const goOffline = () => {
  app.fail({ match: "", action: "drop", times: -1 });
  offline.getEngine()?.setOnline(false);
};
const goOnline = async () => {
  app.fail();
  await offline.syncNow();
};
const ops = () => offline.getSyncSnapshot().ops;
const statuses = () => ops().map((o) => `${o.type}:${o.status}`);
const row = async (sql, params) => (await app.rows(sql, params))[0];
const entries = () => app.rows("select kind, amount::float, due_date::text, created_at from public.credit_entries where owner_id = $1 order by created_at, id", [owner]);

beforeEach(async () => {
  app.fail();
  await authClient.logout().catch(() => {});
  localStorage.clear();
  email = `movil${(user += 1)}@test`;
  owner = await app.addUser(email);
  await app.signIn(email);
  await offline.startOffline(owner);
  await clients.addClient({ name: "Ana", phone: "6000-0001", credit_limit: "100" });
  await products.addProduct({ name: "Arroz", price: "2.50", stock: "10", unit: "unit", min_stock: "1" });
  await offline.syncNow();
});
const ana = async () => (await clients.fetchClients()).find((c) => c.name.startsWith("Ana"));

test("sin conexión se puede vender y cobrar; al volver llega todo, en orden y una sola vez", async () => {
  const client = await ana();
  const [rice] = await products.fetchProducts();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 30, request_id: randomUUID() });
  await credit.addPayment({ client_id: client.id, amount: 12.5, request_id: randomUUID() });
  await products.registerFiadoSale({ client_id: client.id, items: [{ product_id: rice.id, quantity: 2 }], request_id: randomUUID() });
  await clients.addClient({ name: "Beto" });

  assert.equal((await ana()).balance, 22.5, "el saldo local incluye lo pendiente");
  assert.equal(Number((await products.fetchProducts())[0].stock), 8);
  assert.ok((await clients.fetchClients()).some((c) => c.name === "Beto"));
  assert.equal((await entries()).length, 0);

  await goOnline();
  assert.deepEqual((await entries()).map((e) => [e.kind, e.amount]), [["fiado", 30], ["pago", 12.5], ["fiado", 5]]);
  assert.equal(offline.hasUnsynced(), false);
  assert.equal((await ana()).balance, 22.5, "tras sincronizar no se cuenta dos veces");
  assert.equal(Number((await products.fetchProducts())[0].stock), 8);
  const audit = await row("select count(*)::int as n, count(*) filter (where status = 'applied')::int as ok from public.audit_log where owner_id = $1", [owner]);
  assert.deepEqual(audit, { n: 6, ok: 6 });
});

test("la respuesta se pierde: el reintento no repite el fiado", async () => {
  const client = await ana();
  app.fail({ match: "rpc/apply_sync_op", action: "lose-response", times: 1 });
  await credit.addFiado({ client_id: client.id, amount: 40, request_id: randomUUID() });
  await goOnline();
  assert.equal((await entries()).length, 1);
  assert.equal(offline.hasUnsynced(), false);
  assert.equal((await ana()).balance, 40);
});

test("dos ediciones seguidas sin conexión no se declaran en conflicto entre ellas", async () => {
  const client = await ana();
  goOffline();
  await clients.editClient(client, { ...client, phone: "6000-0009" });
  const edited = await ana();
  await clients.editClient(edited, { ...edited, name: "Ana María" });
  await goOnline();
  assert.deepEqual(ops().filter((o) => o.status !== "applied"), []);
  assert.deepEqual(await row("select name, phone from public.clients where id = $1", [client.id]), { name: "Ana María", phone: "6000-0009" });
});

test("otro equipo cambió el mismo cliente: hay conflicto y no se pisa nada hasta decidir", async () => {
  const client = await ana();
  goOffline();
  await clients.editClient(client, { ...client, credit_limit: "500" });
  await as(app.db, owner, (tx) => tx.query("update public.clients set credit_limit = 60 where id = $1", [client.id]));
  await goOnline();
  const [op] = ops().filter((o) => o.status === "conflict");
  assert.ok(op, statuses().join());
  assert.equal(Number((await row("select credit_limit from public.clients where id = $1", [client.id])).credit_limit), 60);
  await offline.getEngine().resolveConflict(op.id, "mine");
  await offline.syncNow();
  assert.equal(Number((await row("select credit_limit from public.clients where id = $1", [client.id])).credit_limit), 500);
});

test("una regla rechaza una venta: se explica, no bloquea a otros clientes y se puede descartar", async () => {
  const client = await ana();
  await clients.addClient({ name: "Beto" });
  await offline.syncNow();
  const beto = (await clients.fetchClients()).find((c) => c.name === "Beto");
  await credit.saveAutoBlock(false);
  await offline.syncNow();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 300, request_id: randomUUID() });
  await credit.addFiado({ client_id: beto.id, amount: 20, request_id: randomUUID() });
  await as(app.db, owner, (tx) => tx.query("update public.profiles set auto_block = true where id = $1", [owner]));
  await goOnline();
  const [rejected] = ops().filter((o) => o.status === "rejected");
  assert.match(rejected.last_error, /Blocked/);
  assert.deepEqual((await entries()).map((e) => e.amount), [20]);
  await offline.getEngine().discard(rejected.id);
  assert.equal(offline.hasUnresolved(), false);
});

test("el servidor caído (503) no rechaza ni pierde el cambio", async () => {
  const client = await ana();
  app.fail({ match: "rpc/apply_sync_op", action: "status", status: 503, times: 1 });
  await credit.addFiado({ client_id: client.id, amount: 15, request_id: randomUUID() });
  assert.deepEqual(ops().filter((o) => ["rejected", "conflict"].includes(o.status)), []);
  await goOnline();
  assert.equal((await entries()).length, 1);
});

test("si la app se cierra con cambios sin enviar, siguen ahí al volver a abrirla", async () => {
  const client = await ana();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 18, request_id: randomUUID() });
  await offline.stopOffline();
  navigator.onLine = false;
  await offline.startOffline(owner);
  assert.equal(offline.hasUnsynced(), true);
  assert.equal((await ana()).balance, 18);
  navigator.onLine = true;
  await goOnline();
  assert.equal((await entries()).length, 1);
});

test("al abrir la app sin red, una lectura que se adelanta a la copia local espera por ella", async () => {
  const client = await ana();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 8, request_id: randomUUID() });
  offline.stopOffline(); // la app se cierra
  const list = await clients.fetchClients(); // al abrirla, la pantalla lee antes de que nadie arranque la copia local
  assert.equal(list.find((c) => c.name === "Ana").balance, 8, "se ve la copia del teléfono con lo pendiente, no un error");

  await offline.wipeOnLogout(owner);
  await authClient.logout().catch(() => {});
  offline.stopOffline();
  await assert.rejects(clients.fetchClients(), "sin sesión no hay copia que enseñar");
});

test("al volver la conexión, la pantalla que se quedó en error se carga sola", async () => {
  const { queryClientInstance } = await app.load("lib/query-client");
  const { QueryObserver } = await import("@tanstack/react-query");
  goOffline();
  const observer = new QueryObserver(queryClientInstance, {
    queryKey: ["prueba-reconexion"],
    retry: false,
    queryFn: () => (offline.getSyncSnapshot().online ? "datos" : Promise.reject(new Error("sin red y sin copia"))),
  });
  const stop = observer.subscribe(() => {});
  await until(() => observer.getCurrentResult().isError);
  app.fail();
  window.dispatchEvent(new Event("online"));
  await until(() => observer.getCurrentResult().data === "datos");
  stop();
});

test("reintentar un rechazo y perder la respuesta: al reabrir la app hay un solo movimiento", async () => {
  const client = await ana();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 60, request_id: randomUUID() });
  await as(app.db, owner, (tx) => tx.query("update public.clients set credit_limit = 50 where id = $1", [client.id]));
  await goOnline();
  const [rejected] = ops().filter((o) => o.status === "rejected");
  assert.ok(rejected, statuses().join());

  await as(app.db, owner, (tx) => tx.query("update public.clients set credit_limit = 100 where id = $1", [client.id]));
  app.fail({ match: "rpc/apply_sync_op", action: "lose-response", times: 1 });
  await offline.getEngine().retry(rejected.id);
  assert.equal(offline.hasUnsynced(), true, "el servidor lo guardó, pero el teléfono no lo sabe");
  offline.stopOffline();
  await offline.startOffline(owner);
  await goOnline();
  assert.deepEqual((await entries()).map((e) => e.amount), [60]);
  assert.equal(offline.hasUnresolved(), false);
});

test("cerrar sesión con cambios sin enviar no los borra ni los envía con otra cuenta", async () => {
  const client = await ana();
  goOffline();
  await credit.addFiado({ client_id: client.id, amount: 25, request_id: randomUUID() });
  await authClient.logout();
  assert.equal(readStoredSession(), null);

  app.fail();
  const other = await app.addUser("otra-cuenta@test");
  await app.signIn("otra-cuenta@test");
  await offline.startOffline(other);
  await offline.syncNow();
  assert.equal(Number((await row("select count(*) as n from public.credit_entries where owner_id = $1", [other])).n), 0);
  assert.equal((await entries()).length, 0);
  assert.equal((await clients.fetchClients()).length, 0, "la otra cuenta no ve datos ajenos");

  await authClient.logout();
  await app.signIn(email);
  await offline.startOffline(owner);
  await offline.syncNow();
  assert.deepEqual((await entries()).map((e) => e.amount), [25]);
});

test("con una base sin apply_sync_op (modo compatible) tampoco se duplica", async () => {
  await authClient.logout();
  await app.db.exec("alter function public.apply_sync_op(jsonb) rename to apply_sync_op_off");
  try {
    await app.signIn(email);
    await offline.startOffline(owner);
    const client = await ana();
    app.fail({ match: "POST /rest/v1/credit_entries", action: "lose-response", times: 1 });
    await credit.addFiado({ client_id: client.id, amount: 80, request_id: randomUUID() });
    await goOnline();
    // El segundo intento supera el límite de 100: el servidor protesta, pero la fila ya existe y es la misma.
    assert.deepEqual((await entries()).map((e) => e.amount), [80]);
    assert.equal(offline.hasUnsynced(), false);
    assert.equal(offline.hasUnresolved(), false);
  } finally {
    await app.db.exec("alter function public.apply_sync_op_off(jsonb) rename to apply_sync_op");
  }
});

test("un tipo que el servidor todavía no conoce no se da por aplicado", async () => {
  await assert.rejects(
    as(app.db, owner, (tx) => tx.query("select public.apply_sync_op($1)", [JSON.stringify({ id: randomUUID(), type: "client.nuevo", payload: {} })])),
    /Unknown operation type/
  );
  await until(() => !offline.hasUnsynced());
});
