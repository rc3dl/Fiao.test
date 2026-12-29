// "Guardar mi libreta": lo que sale en el archivo tiene que cuadrar con la cuenta, o no sale.
import test from "node:test";
import assert from "node:assert/strict";
import { computeClientStats } from "../src/lib/credit.js";
import { INCOMPLETE, MISMATCH, notebookFileName, notebookSheets } from "../src/lib/notebook.js";
import { buildXlsx, dateCell, S } from "../src/lib/xlsxWriter.js";

const NOW = new Date("2026-12-26T02:00:00Z"); // en Panamá todavía es 25
const e = (id, client_id, kind, amount, created_at, due_date = null, description = null) => ({ id, client_id, kind, amount, created_at, due_date, description });
const entries = [
  e("f1", "c1", "fiado", "0.10", "2026-12-01T15:00:00Z", "2026-12-10"),
  e("f2", "c1", "fiado", "20.20", "2026-12-20T03:00:00Z", "2027-01-04", "Arroz & <leche>"),
  e("p1", "c1", "pago", "0.10", "2026-12-21T15:00:00Z", null, "Partial payment"),
  e("f3", "c2", "fiado", "5.00", "2026-12-01T15:00:00Z", "2026-12-16"),
  e("f4", "c3", "fiado", "7.00", "2026-11-01T15:00:00Z", "2026-11-16"),
  e("p4", "c3", "pago", "7.00", "2026-11-02T15:00:00Z"),
];
const person = (id, name, more = {}) => ({ id, name, phone: null, credit_limit: null, archived: false, ...more, ...computeClientStats(entries.filter((x) => x.client_id === id), "2026-12-25") });
const data = () => ({
  clients: [person("c2", "Zoila", { credit_limit: "0" }), person("c1", "Ana", { phone: "6000-0001" })],
  archived: [person("c3", "Mario", { archived: true })],
  entries, products: [{ name: "Arroz", category: null, price: 0.6, unit: "lb", stock: 4.5, min_stock: 1 }], store: "Tienda", now: NOW,
});
const value = (cell) => (cell && typeof cell === "object" ? cell.v : cell);

test("clientes, archivados y movimientos completos, y la deuda suma lo mismo al céntimo", () => {
  const { sheets, total, today } = notebookSheets(data());
  assert.equal(total, 25.2);
  assert.equal(today, "2026-12-25");
  const [, clients, ledger, products] = sheets.map((s) => s.rows.slice(1).map((r) => r.map(value)));
  assert.deepEqual(clients.map((r) => r[0]), ["Ana", "Mario", "Zoila"]);
  assert.deepEqual(clients[0], ["Ana", "6000-0001", 20.2, 0, dateCell("2027-01-04").v, null, null]);
  assert.equal(clients[1][6], "Sí");
  assert.deepEqual([clients[2][3], clients[2][5]], [5, 0], "un límite de cero no es lo mismo que no tener límite propio");
  assert.equal(ledger.length, entries.length);
  assert.equal(Math.round(ledger.reduce((s, r) => s + (r[5] ?? 0) - (r[6] ?? 0), 0) * 100), 2520);
  const rice = ledger.find((r) => r[4] === "Arroz & <leche>");
  assert.equal(rice[0], dateCell("2026-12-19").v, "la fecha es la del día en Panamá");
  assert.ok(ledger.some((r) => r[4] === "Abono parcial"));
  assert.equal(products.length, 1);
});

test("sin teléfonos: no aparece ninguno en el archivo, y dos clientes con el mismo nombre se distinguen", () => {
  const twins = data();
  twins.clients[0] = { ...twins.clients[0], name: "Ana", phone: "6000-0002" };
  const { sheets, total } = notebookSheets({ ...twins, phones: false });
  assert.equal(total, 25.2);
  const xml = new TextDecoder().decode(buildXlsx(sheets));
  assert.ok(!xml.includes("6000-000") && !xml.includes("Teléfono"));
  const [, clients, ledger] = sheets.map((s) => s.rows.map((r) => r.map(value)));
  assert.deepEqual(clients.map((r) => r[0]), ["Cliente", "Ana", "Ana (2)", "Mario"]);
  assert.ok(clients.every((r) => r.length === 6) && ledger.every((r) => r.length === 8));
  assert.equal(ledger[0][4], "Fiado");
});

test("Android: el resumen dice de cuándo son los datos y qué cambios faltan por confirmar", () => {
  const rows = (sync) => notebookSheets({ ...data(), sync }).sheets[0].rows.map((r) => r.map(value));
  const offline = rows({ readAt: "2026-12-24T15:00:00Z", unsent: 2, rejected: 1 });
  assert.match(offline.find((r) => r[0] === "Datos recibidos del servidor")[1], /24 de diciembre/);
  assert.ok(offline.some((r) => r[0]?.includes("sin confirmar (incluidos)") && r[1] === 2));
  assert.ok(offline.some((r) => r[0]?.includes("rechazados (no incluidos)") && r[1] === 1));
  assert.deepEqual(rows({ readAt: null, unsent: 0, rejected: 0 }), rows(null));
});

test("si falta un cliente o las cuentas no cuadran, no hay archivo", () => {
  const missing = data();
  missing.archived = [];
  assert.throws(() => notebookSheets(missing), { message: INCOMPLETE });
  const wrong = data();
  wrong.clients[0] = { ...wrong.clients[0], balance: 4 };
  assert.throws(() => notebookSheets(wrong), { message: MISMATCH });
});

test("Excel: encabezado fijo, filtro y fechas en el orden que Excel exige; una celda vacía no escribe «null»", () => {
  const xml = new TextDecoder().decode(buildXlsx(notebookSheets({ ...data(), language: "en" }).sheets));
  const order = ["<sheetViews>", "<cols>", "<sheetData>", '<autoFilter ref="A1:G4"/>'].map((tag) => xml.indexOf(tag, xml.indexOf("sheet2.xml<")));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? 0)), order.join());
  assert.ok(!/>null</.test(xml));
  assert.ok(xml.includes("Arroz &amp; &lt;leche&gt;"));
  assert.equal(dateCell("2026-12-25").v, 46381);
  assert.equal(dateCell(null), null);
});

test("la libreta Excel usa encabezados y estados chinos sin traducir datos del comerciante", () => {
  const simplified = notebookSheets({ ...data(), language: "zh-Hans" });
  const traditional = notebookSheets({ ...data(), language: "zh-Hant-TW" });
  assert.deepEqual(simplified.sheets.map((sheet) => sheet.name), ["汇总", "客户", "交易记录", "在售商品"]);
  assert.deepEqual(traditional.sheets.map((sheet) => sheet.name), ["彙總", "客戶", "交易紀錄", "在售商品"]);
  const ledger = simplified.sheets[2].rows.map((row) => row.map(value));
  assert.ok(ledger.some((row) => row[4] === "Arroz & <leche>"));
  assert.ok(ledger.some((row) => row[4] === "部分收款"));
  assert.equal(ledger[0][5], "赊账金额");
  const xml = new TextDecoder().decode(buildXlsx(simplified.sheets));
  assert.ok(xml.includes("FIA'O - 我的账本"));
  assert.ok(xml.includes("待收款"));
  assert.ok(xml.includes("Arroz &amp; &lt;leche&gt;"));
  assert.equal(simplified.total, 25.2);
  assert.equal(traditional.total, 25.2);
});

test("el nombre del Excel de la libreta sigue el idioma seleccionado", () => {
  assert.equal(notebookFileName("zh-Hans", "2026-12-25"), "FIAO-账本-2026-12-25.xlsx");
  assert.equal(notebookFileName("zh-Hant-TW", "2026-12-25"), "FIAO-帳本-2026-12-25.xlsx");
  assert.equal(notebookFileName("en", "2026-12-25"), "fiao-notebook-2026-12-25.xlsx");
  assert.equal(notebookFileName("es", "2026-12-25"), "fiao-libreta-2026-12-25.xlsx");
});

test("Excel usa año/mes/día en las fechas de las libretas chinas", () => {
  assert.equal(dateCell("2026-12-25").s, S.date);
  assert.equal(dateCell("2026-12-25", "zh-CN").s, S.dateYmd);
  assert.equal(dateCell("2026-12-25", "zh-TW").s, S.dateYmd);
  assert.equal(dateCell("2026-12-25", "es-PA").s, S.date);
  const hans = notebookSheets({ ...data(), language: "zh-Hans" }).sheets;
  const hant = notebookSheets({ ...data(), language: "zh-Hant-TW" }).sheets;
  assert.equal(hans[2].rows[1][0].s, S.dateYmd);
  assert.equal(hant[2].rows[1][0].s, S.dateYmd);
  assert.equal(new TextDecoder().decode(buildXlsx(hans)).includes('formatCode="yyyy/mm/dd"'), true);
});
