// Ejecuta el SQL REAL del proyecto en un Postgres en memoria, con dos comercios y sin sesión.
// Si alguien borra una política, un bloqueo o una regla, estas pruebas fallan (leer el SQL como texto no lo detectaba).
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { as, createDb, createUser, migration, SCHEMA } from "./support/localDb.mjs";
import { computeClientStats, todayPanama } from "../src/lib/credit.js";

const LATEST = [SCHEMA];
const one = async (tx, sql, params) => (await tx.query(sql, params)).rows[0];
const denied = (code) => (error) => error.code === code;

// Un comercio con un cliente y un producto. Devuelve atajos para escribir como lo hace la app.
async function store(db, email, { limit = 100 } = {}) {
  const owner = await createUser(db, email);
  const run = (work) => as(db, owner, work);
  const { client, product } = await run(async (tx) => ({
    client: (await one(tx, "insert into public.clients (name, credit_limit) values ('Cliente', $1) returning id", [limit])).id,
    product: (await one(tx, "insert into public.products (name, price, stock, unit, min_stock) values ('Arroz', 1.25, 10, 'lb', 1) returning id")).id,
  }));
  return {
    owner, run, client, product,
    entry: (kind, amount, extra = {}) =>
      run((tx) => one(tx, "insert into public.credit_entries (client_id, kind, amount, created_at) values ($1, $2, $3, coalesce($4, now())) returning *", [extra.client ?? client, kind, amount, extra.at ?? null])),
    sale: (quantity, key = randomUUID(), productId = product) =>
      run(async (tx) => (await one(tx, "select public.register_fiado_sale($1, $2, null, null, $3) as id", [client, JSON.stringify([{ product_id: productId, quantity }]), key])).id),
    sync: (op) =>
      run(async (tx) => (await one(tx, "select public.apply_sync_op($1) as r", [JSON.stringify({ id: randomUUID(), occurred_at: new Date().toISOString(), device_id: "test", ...op })])).r),
    count: (table) => run(async (tx) => Number((await one(tx, `select count(*) as n from public.${table}`)).n)),
  };
}

test("todas las tablas públicas tienen RLS activado", async () => {
  const db = await createDb({ files: LATEST });
  const { rows } = await db.query("select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'");
  assert.ok(rows.length >= 9);
  assert.deepEqual(rows.filter((r) => !r.relrowsecurity).map((r) => r.relname), []);
});

test("un comercio no puede leer ni escribir los datos de otro, y sin sesión no se ve nada", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const b = await store(db, "b@test");
  await a.sale(2);
  await a.sync({ type: "reminder.log", record_id: randomUUID(), payload: { client_id: a.client, message: "hola" } });
  await a.run((tx) => tx.query("insert into public.contact_messages (name, email, message) values ('A', 'a@test', 'un mensaje de prueba')"));

  const tables = ["profiles", "clients", "products", "credit_entries", "credit_entry_items", "reminders", "contact_messages", "audit_log", "client_balances"];
  for (const table of tables) {
    const key = { profiles: "id", contact_messages: "user_id" }[table] || "owner_id";
    const seen = await b.run((tx) => one(tx, `select count(*) as n from public.${table} where ${key} = $1`, [a.owner]));
    assert.equal(Number(seen.n), 0, `B ve filas de A en ${table}`);
    assert.ok(Number((await a.run((tx) => one(tx, `select count(*) as n from public.${table}`))).n) > 0, `A no ve lo suyo en ${table}`);
    const anon = await as(db, null, (tx) => one(tx, `select count(*) as n from public.${table}`)).catch((e) => e);
    assert.ok(anon.code === "42501" || Number(anon.n) === 0, `sin sesión se lee ${table}`);
  }

  // Escribir sobre lo ajeno: 0 filas, rechazo de RLS o de clave foránea compuesta. Nunca un cambio.
  const changed = await b.run(async (tx) => (await tx.query("update public.clients set name = 'x' where id = $1 returning id", [a.client])).rows.length);
  assert.equal(changed, 0);
  await assert.rejects(b.run((tx) => tx.query("insert into public.clients (owner_id, name) values ($1, 'intruso')", [a.owner])), denied("42501"));
  await assert.rejects(b.entry("fiado", 5, { client: a.client }), /Customer not found/);
  await assert.rejects(b.sale(1, randomUUID(), a.product), /Product not found/);
  assert.equal((await b.sync({ type: "client.update", record_id: a.client, payload: { name: "x" } })).status, "rejected");
  await assert.rejects(as(db, null, (tx) => tx.query("select public.apply_sync_op('{}')")), denied("42501"));
  await assert.rejects(as(db, null, (tx) => tx.query("select public.register_fiado_sale(null, null)")), denied("42501"));
});

test("el libro no se edita ni se borra", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const { id } = await a.entry("fiado", 20);
  for (const sql of ["update public.credit_entries set amount = 1 where id = $1 returning id", "delete from public.credit_entries where id = $1 returning id"]) {
    const rows = await a.run((tx) => tx.query(sql, [id])).then((r) => r.rows, (e) => (assert.equal(e.code, "42501"), []));
    assert.equal(rows.length, 0);
  }
  assert.equal(await a.count("credit_entries"), 1);
});

test("reglas del fiado: límite, pago mayor que la deuda y vencimiento por defecto", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test", { limit: 50 });
  const first = await a.entry("fiado", 50);
  assert.ok(first.due_date, "sin vencimiento por defecto");
  await assert.rejects(a.entry("fiado", 0.01), /Blocked/);
  await assert.rejects(a.entry("pago", 50.01), /higher than the debt/);
  await a.entry("pago", 50);
  await a.run((tx) => tx.query("update public.profiles set auto_block = false where id = $1", [a.owner]));
  await a.entry("fiado", 500);
  await assert.rejects(a.entry("fiado", 0), denied("23514"));
});

test("una venta repetida con la misma clave no se duplica ni descuenta inventario dos veces", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const key = randomUUID();
  assert.equal(await a.sale(2.5, key), key);
  assert.equal(await a.sale(2.5, key), key);
  const stock = await a.run((tx) => one(tx, "select stock from public.products"));
  assert.equal(Number(stock.stock), 7.5);
  assert.equal(await a.count("credit_entries"), 1);
  assert.equal(Number((await a.run((tx) => one(tx, "select amount from public.credit_entries"))).amount), 3.13);
  await assert.rejects(a.sale(99), /Not enough stock/);
  await assert.rejects(a.run((tx) => tx.query("select public.register_fiado_sale($1, '[]')", [a.client])), /idempotency key/);
});

test("no se archiva un cliente con deuda y un archivado no recibe fiados", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  await a.entry("fiado", 10);
  const archive = () => a.run((tx) => tx.query("update public.clients set archived = true where id = $1", [a.client]));
  await assert.rejects(archive(), /outstanding balance/);
  await a.entry("pago", 10);
  await archive();
  await assert.rejects(a.entry("fiado", 5), /archived/);
});

test("sincronización: reintento, conflicto y edición parcial", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const op = { id: randomUUID(), type: "credit.fiado", record_id: randomUUID(), payload: { client_id: a.client, amount: "12.50" } };
  assert.equal((await a.sync(op)).status, "applied");
  assert.equal((await a.sync(op)).status, "duplicate");
  assert.equal(await a.count("credit_entries"), 1);

  const base = (await a.run((tx) => one(tx, "select to_jsonb(c) ->> 'updated_at' as v from public.clients c"))).v;
  const edit = await a.sync({ type: "client.update", record_id: a.client, base_version: base, payload: { phone: "6000-0001" } });
  assert.equal(edit.status, "applied");
  assert.ok(edit.version && edit.version !== base, "no devuelve la versión nueva");
  const late = await a.sync({ type: "client.update", record_id: a.client, base_version: base, payload: { name: "Otro" } });
  assert.equal(late.status, "conflict");
  assert.equal(late.row.phone, "6000-0001");
  const row = await a.run((tx) => one(tx, "select name, phone, credit_limit from public.clients"));
  assert.deepEqual({ ...row, credit_limit: Number(row.credit_limit) }, { name: "Cliente", phone: "6000-0001", credit_limit: 100 });
});

test("sincronización: una regla rechaza para siempre; un tipo desconocido o un fallo técnico se pueden reintentar", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const blocked = await a.sync({ type: "credit.fiado", record_id: randomUUID(), payload: { client_id: a.client, amount: "999" } });
  assert.equal(blocked.status, "rejected");
  assert.match(blocked.message, /Blocked/);
  assert.equal((await a.sync({ type: "product.create", record_id: randomUUID(), payload: { name: "x", price: "abc" } })).status, "rejected");
  const before = await a.count("audit_log");

  await assert.rejects(a.sync({ type: "client.restore", record_id: a.client, payload: {} }), /Unknown operation type/);
  await assert.rejects(a.sync({ type: "raro", payload: {} }), /Unknown operation type/);
  // Fallo técnico: falta un permiso. Antes quedaba como "rechazada" para siempre; ahora no deja rastro y se reintenta.
  await db.exec("revoke update on public.clients from authenticated");
  const op = { id: randomUUID(), type: "client.update", record_id: a.client, payload: { name: "Nuevo" } };
  await assert.rejects(a.sync(op), denied("42501"));
  assert.equal(await a.count("audit_log"), before);
  await db.exec("grant update on public.clients to authenticated");
  assert.equal((await a.sync(op)).status, "applied");
});

test("la fecha de un movimiento no puede ser futura y el antispam no se esquiva con una fecha vieja", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test");
  const entry = await a.entry("fiado", 5, { at: "2099-01-01T00:00:00Z" });
  assert.ok(new Date(entry.created_at) <= new Date());
  const past = await a.entry("fiado", 5, { at: "2026-11-01T12:00:00Z" });
  assert.equal(new Date(past.created_at).toISOString(), "2026-11-01T12:00:00.000Z"); // la fecha real de una venta sin conexión se respeta

  const message = () => a.run((tx) => tx.query("insert into public.contact_messages (name, email, message, created_at) values ('A', 'a@test', 'un mensaje de prueba', '2020-01-01')"));
  await message();
  await assert.rejects(message(), /wait a minute/);
});

test("client_balances da el mismo saldo y vencido que la app (FIFO)", async () => {
  const db = await createDb({ files: LATEST });
  const a = await store(db, "a@test", { limit: 100000 });
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let c = 0; c < 6; c += 1) {
    const client = (await a.run((tx) => one(tx, "insert into public.clients (name, credit_limit) values ($1, 100000) returning id", [`C${c}`]))).id;
    let balance = 0;
    for (let i = 0; i < 12; i += 1) {
      const pago = balance > 100 && random() < 0.4;
      const cents = pago ? 1 + Math.floor(random() * (balance - 1)) : 100 + Math.floor(random() * 5000);
      balance += pago ? -cents : cents;
      const at = new Date(Date.now() - (70 - i * 5) * 86400000).toISOString();
      await a.run((tx) => tx.query(
        "insert into public.credit_entries (client_id, kind, amount, created_at, due_date) values ($1, $2, $3, $4, case when $2 = 'fiado' then ($4::timestamptz)::date + $5::int end)",
        [client, pago ? "pago" : "fiado", (cents / 100).toFixed(2), at, Math.floor(random() * 60)]
      ));
    }
    const { rows } = await a.run((tx) => tx.query("select id, kind, amount, due_date::text, created_at::text from public.credit_entries where client_id = $1", [client]));
    const app = computeClientStats(rows, todayPanama());
    const view = await a.run((tx) => one(tx, "select balance, overdue_balance from public.client_balances where client_id = $1", [client]));
    assert.deepEqual([Number(view.balance), Number(view.overdue_balance)], [app.balance, app.overdue]);
  }
});

test("un proyecto nuevo de Supabase, sin permisos por defecto, funciona con schema.sql", async () => {
  const db = await createDb({ files: LATEST, defaultGrants: false });
  const a = await store(db, "a@test");
  await a.sale(1);
  assert.equal((await a.sync({ type: "profile.update", payload: { store_name: "Tienda" } })).status, "applied");
  await a.run((tx) => tx.query("select * from public.client_balances"));
  await as(db, null, (tx) => tx.query("select * from public.app_releases"));
  await as(db, null, (tx) => tx.query("insert into public.app_releases (version_name, version_code, apk_url) values ('1.0.0', 10000, 'https://x')"), "service_role");
  await assert.rejects(a.run((tx) => tx.query("insert into public.app_releases (version_name, version_code, apk_url) values ('9.9.9', 90909, 'https://x')")), denied("42501"));
  await assert.rejects(as(db, null, (tx) => tx.query("select * from public.clients")), denied("42501"));
});

// Todo lo que define el comportamiento de la base, leído del catálogo.
async function shape(db) {
  const list = async (sql) => (await db.query(sql)).rows.map((r) => Object.values(r).join(" | ").replace(/\r/g, "")).sort();
  return {
    functions: await list("select p.oid::regprocedure::text as name, regexp_replace(pg_get_functiondef(p.oid), '(--[^\\n]*|\\s+)', ' ', 'g') as def, p.proacl::text from pg_proc p where p.pronamespace = 'public'::regnamespace"),
    policies: await list("select tablename, policyname, cmd, roles::text, qual, with_check from pg_policies where schemaname = 'public'"),
    triggers: await list("select pg_get_triggerdef(oid) as def from pg_trigger where not tgisinternal"),
    indexes: await list("select indexdef from pg_indexes where schemaname = 'public'"),
    constraints: await list("select conrelid::regclass::text as t, conname, pg_get_constraintdef(oid) as def from pg_constraint where connamespace = 'public'::regnamespace and contype <> 'n'"),
    columns: await list("select table_name, column_name, data_type, is_nullable, column_default from information_schema.columns where table_schema = 'public'"),
    views: await list("select viewname, definition from pg_views where schemaname = 'public'"),
    grants: await list("select table_name, grantee, privilege_type from information_schema.role_table_grants where table_schema = 'public'"),
  };
}

test("las migraciones se pueden repetir y dejan la base igual que schema.sql", async () => {
  const expected = await shape(await createDb({ files: LATEST }));
  const upgraded = await shape(await createDb({ files: [SCHEMA, migration("003a_server_guards"), migration("003a_server_guards"), migration("003_sync_and_archive_guards"), migration("004_grants_and_sync_errors"), migration("004_grants_and_sync_errors")] }));
  for (const part of Object.keys(expected)) assert.deepEqual(upgraded[part], expected[part], part);
});
