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

test("las alertas localizan deudas y existencias sin traducir nombres propios", () => {
  const data = {
    clients: [{ id: "c", name: "Li Wen", overdue: 4.5, dueToday: 1 }],
    lowStock: [{ id: "p", name: "Rice", unit: "unit", stock: 2, min_stock: 5 }],
  };
  const hans = alerts.buildAlerts(data, "zh-Hans");
  const hant = alerts.buildAlerts(data, "zh-Hant-TW");
  assert.equal(hans[0].title, "Li Wen 的欠款已逾期");
  assert.equal(hans[1].title, "Rice 库存偏低");
  assert.ok(hans[1].detail.includes("剩余 2 件"));
  assert.equal(hant[1].title, "Rice 庫存偏低");
  assert.ok(hant[1].detail.includes("剩餘 2 件"));
});


test("las alertas de existencias reutilizan los plurales en inglés y español", () => {
  const lowStock = [
    { id: "unit-one", name: "Unit", unit: "unit", stock: 1, min_stock: 5 },
    { id: "unit-many", name: "Units", unit: "unit", stock: 2, min_stock: 5 },
    { id: "bottle-one", name: "Bottle", unit: "bottle", stock: 1, min_stock: 5 },
    { id: "bottle-many", name: "Bottles", unit: "bottle", stock: 2, min_stock: 5 },
    { id: "pack-many", name: "Packs", unit: "pack", stock: 2, min_stock: 5 },
    { id: "box-many", name: "Boxes", unit: "box", stock: 2, min_stock: 5 },
    { id: "bag-many", name: "Bags", unit: "bag", stock: 2, min_stock: 5 },
    { id: "liter-many", name: "Liters", unit: "liter", stock: 2, min_stock: 5 },
    { id: "lb-many", name: "Pounds", unit: "lb", stock: 2, min_stock: 5 },
  ];
  const details = (language) => Object.fromEntries(
    alerts.buildAlerts({ clients: [], lowStock }, language).map(({ id, detail }) => [id, detail])
  );

  const english = details("en");
  assert.equal(english["stock-unit-one"], "1 unit left (alert at 5)");
  assert.equal(english["stock-unit-many"], "2 units left (alert at 5)");
  assert.equal(english["stock-bottle-one"], "1 bottle left (alert at 5)");
  assert.equal(english["stock-bottle-many"], "2 bottles left (alert at 5)");
  assert.equal(english["stock-box-many"], "2 boxes left (alert at 5)");
  assert.equal(english["stock-lb-many"], "2 lb left (alert at 5)");

  const spanish = details("es");
  assert.equal(spanish["stock-unit-one"], "1 unidad disponible (alerta en 5)");
  assert.equal(spanish["stock-unit-many"], "2 unidades disponibles (alerta en 5)");
  assert.equal(spanish["stock-bottle-one"], "1 botella disponible (alerta en 5)");
  assert.equal(spanish["stock-bottle-many"], "2 botellas disponibles (alerta en 5)");
  assert.equal(spanish["stock-pack-many"], "2 paquetes disponibles (alerta en 5)");
  assert.equal(spanish["stock-box-many"], "2 cajas disponibles (alerta en 5)");
  assert.equal(spanish["stock-bag-many"], "2 bolsas disponibles (alerta en 5)");
  assert.equal(spanish["stock-liter-many"], "2 litros disponibles (alerta en 5)");
  assert.equal(spanish["stock-lb-many"], "2 lb disponibles (alerta en 5)");
});

test("las alertas chinas localizan también las libras y las unidades por pieza", () => {
  const data = {
    clients: [],
    lowStock: [
      { id: "lb", name: "Rice", unit: "lb", stock: 2, min_stock: 5 },
      { id: "unit", name: "Bread", unit: "unit", stock: 1, min_stock: 3 },
      { id: "kg", name: "Flour", unit: "kg", stock: 2, min_stock: 5 },
      { id: "bottle", name: "Milk", unit: "bottle", stock: 2, min_stock: 5 },
      { id: "pack", name: "Snacks", unit: "pack", stock: 2, min_stock: 5 },
      { id: "box", name: "Boxes", unit: "box", stock: 2, min_stock: 5 },
      { id: "bag", name: "Rice bag", unit: "bag", stock: 2, min_stock: 5 },
      { id: "liter", name: "Water", unit: "liter", stock: 2, min_stock: 5 },
    ],
  };
  const byId = (language) => Object.fromEntries(
    alerts.buildAlerts(data, language).map(({ id, detail }) => [id, detail])
  );
  const hans = byId("zh-Hans");
  const hant = byId("zh-Hant-TW");
  assert.ok(hans["stock-unit"].includes("剩余 1 件"));
  assert.ok(hans["stock-lb"].includes("剩余 2 磅"));
  assert.ok(hans["stock-kg"].includes("剩余 2 公斤"));
  assert.ok(hans["stock-bottle"].includes("剩余 2 瓶"));
  assert.ok(hans["stock-pack"].includes("剩余 2 包"));
  assert.ok(hans["stock-box"].includes("剩余 2 箱"));
  assert.ok(hans["stock-bag"].includes("剩余 2 袋"));
  assert.ok(hans["stock-liter"].includes("剩余 2 升"));
  assert.ok(hant["stock-unit"].includes("剩餘 1 件"));
  assert.ok(hant["stock-lb"].includes("剩餘 2 磅"));
  assert.ok(hant["stock-kg"].includes("剩餘 2 公斤"));
  assert.ok(hant["stock-bottle"].includes("剩餘 2 瓶"));
  assert.ok(hant["stock-pack"].includes("剩餘 2 包"));
  assert.ok(hant["stock-box"].includes("剩餘 2 箱"));
  assert.ok(hant["stock-bag"].includes("剩餘 2 袋"));
  assert.ok(hant["stock-liter"].includes("剩餘 2 公升"));
});

test("las alertas chinas describen el mínimo como umbral de aviso", () => {
  const data = { clients: [], lowStock: [{ id: "p", name: "Rice", unit: "unit", stock: 2, min_stock: 5 }] };
  const hans = alerts.buildAlerts(data, "zh-Hans")[0];
  const hant = alerts.buildAlerts(data, "zh-Hant-TW")[0];
  assert.ok(hans.detail.includes("（提醒阈值：5）"));
  assert.ok(hant.detail.includes("（提醒門檻：5）"));
  assert.doesNotMatch(hans.detail, /低于 5 时提醒/);
  assert.doesNotMatch(hant.detail, /低於 5 時提醒/);
});

test("el detalle de una alerta china separa el importe vencido del que vence hoy", () => {
  const data = { clients: [{ id: "c", name: "Li Wen", overdue: 4.5, dueToday: 1 }], lowStock: [] };
  const hans = alerts.buildAlerts(data, "zh-Hans")[0];
  const hant = alerts.buildAlerts(data, "zh-Hant-TW")[0];
  assert.ok(hans.detail.includes("逾期金额：B/. 4.50"));
  assert.ok(hans.detail.includes("另有今日到期款项：B/. 1.00"));
  assert.ok(hant.detail.includes("逾期金額：B/. 4.50"));
  assert.ok(hant.detail.includes("另有今日到期款項：B/. 1.00"));
});
