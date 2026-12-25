// Avisos: lo que cuenta la campana y lo que resume el recordatorio diario de Android.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let server, alerts;
before(async () => {
  // vite.config.js detiene GitHub Actions si faltan estas variables; aquí no se conecta a nada.
  process.env.VITE_SUPABASE_URL = "http://127.0.0.1";
  process.env.VITE_SUPABASE_ANON_KEY = "test-anon-key";
  server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
  alerts = await server.ssrLoadModule("/src/lib/alerts.js");
});
after(() => server?.close());

test("solo cuentan los clientes vencidos y los productos que la app marcó con pocas existencias", () => {
  const list = alerts.buildAlerts({
    clients: [{ id: "a", name: "Ana", overdue: 0 }, { id: "b", name: "Beto", overdue: 3.5 }, { id: "c", name: "Caro", overdue: 10, dueToday: 2 }, { id: "d", name: "Dora", overdue: 0, dueToday: 4 }],
    lowStock: [{ id: "p", name: "Pan", unit: "unit", stock: 0, min_stock: 5 }],
  }, "es");
  assert.deepEqual(list.map((a) => a.id), ["overdue-c", "overdue-b", "today-d", "stock-p"], "primero la deuda vencida más grande; quien ya está vencido no sale dos veces");
  assert.deepEqual(alerts.countAlerts(list), { overdue: 2, stock: 1 });
  assert.deepEqual(alerts.countAlerts([]), { overdue: 0, stock: 0 });
});
