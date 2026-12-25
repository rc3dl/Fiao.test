// Avisos: lo que cuenta la campana y lo que resume el recordatorio diario de Android.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";

let server, alerts;
before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
  alerts = await server.ssrLoadModule("/src/lib/alerts.js");
});
after(() => server?.close());

test("solo cuentan los clientes vencidos y los productos que la app marcó con pocas existencias", () => {
  const list = alerts.buildAlerts({
    clients: [{ id: "a", name: "Ana", overdue: 0 }, { id: "b", name: "Beto", overdue: 3.5 }, { id: "c", name: "Caro", overdue: 10 }],
    lowStock: [{ id: "p", name: "Pan", unit: "unit", stock: 0, min_stock: 5 }],
  }, "es");
  assert.deepEqual(list.map((a) => a.id), ["overdue-c", "overdue-b", "stock-p"], "primero la deuda vencida más grande");
  assert.deepEqual(alerts.countAlerts(list), { overdue: 2, stock: 1 });
  assert.deepEqual(alerts.countAlerts([]), { overdue: 0, stock: 0 });
});
