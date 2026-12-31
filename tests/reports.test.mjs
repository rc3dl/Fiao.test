import test from "node:test";
import assert from "node:assert/strict";
import { buildReport, presetRange, previousRange, percentages, percentChange, allowedClientIds, paginate, reportTables, MISMATCH, oldestRead, longYmd } from "../src/lib/reports.js";
import { drawReportPdf } from "../src/lib/reportPdf.js";
import { reportSheets } from "../src/lib/reportSheets.js";
import { buildXlsx } from "../src/lib/xlsxWriter.js";
import { jsPDF } from "jspdf";
import { computeClientStats } from "../src/lib/credit.js";

const TODAY = "2026-11-14";
const e = (id, client_id, kind, amount, created_at, due_date = null) => ({ id, client_id, kind, amount, created_at, due_date });
const entries = [
  e("f1", "c1", "fiado", 40, "2026-10-05T15:00:00Z", "2026-10-20"),
  e("p1", "c1", "pago", 10, "2026-10-12T15:00:00Z"),
  e("f2", "c2", "fiado", 25, "2026-11-10T15:00:00Z", "2026-11-25"),
  e("p2", "c1", "pago", 5, "2026-11-12T15:00:00Z"), // posterior al mes pasado
];
const mkClients = () =>
  ["c1", "c2", "c3"].map((id) => ({ id, name: id, created_at: "2026-09-01T00:00:00Z", ...computeClientStats(entries.filter((x) => x.client_id === id), TODAY) }));
const report = (from, to, extra = {}) => buildReport({ clients: mkClients(), entries, from, to, today: TODAY, ...extra });

test("presets y período anterior (mes, mes pasado, 30 días, año)", () => {
  assert.deepEqual(presetRange("month", TODAY), { from: "2026-11-01", to: TODAY });
  assert.deepEqual(presetRange("lastMonth", TODAY), { from: "2026-10-01", to: "2026-10-31" });
  assert.deepEqual(presetRange("last30", TODAY), { from: "2026-10-16", to: TODAY });
  assert.deepEqual(presetRange("year", TODAY), { from: "2026-01-01", to: TODAY });
  assert.deepEqual(presetRange("lastMonth", "2027-01-10"), { from: "2026-12-01", to: "2026-12-31" }, "cambio de año");
  assert.deepEqual(previousRange("2026-11-01", "2026-11-14"), { from: "2026-10-18", to: "2026-10-31" });
});

test("actividad del período: solo cuenta movimientos dentro del rango", () => {
  const r = report("2026-10-01", "2026-10-31");
  assert.equal(r.cards.collected, 10, "el pago de noviembre no entra en octubre");
  assert.equal(r.issued, 40);
  assert.deepEqual(r.rows.map((x) => x.id), ["p1", "f1"]);
});

test("semántica fijada: la cartera (activeCredit) es la ACTUAL aunque el período sea pasado", () => {
  const past = report("2026-10-01", "2026-10-31");
  const now = report("2026-11-01", "2026-11-14");
  assert.equal(past.cards.activeCredit, now.cards.activeCredit);
  assert.equal(past.cards.activeCredit, 50); // 40-15 + 25
  assert.equal(past.asOf, TODAY);
});

test("comparación de la cartera con el inicio del período", () => {
  const r = report("2026-11-01", "2026-11-14");
  // saldo al 31-oct = 40-10 = 30; hoy = 50
  assert.equal(r.cards.activeCreditChange.pct, 67);
});

test("rango de un día, sin actividad y cliente archivado/sin movimientos", () => {
  const one = report("2026-11-10", "2026-11-10");
  assert.equal(one.issued, 25);
  assert.equal(one.cards.collected, 0);
  const empty = report("2026-01-01", "2026-01-31");
  assert.equal(empty.rows.length, 0);
  assert.equal(empty.cards.newCustomers, 0);
  assert.equal(empty.breakdown.reduce((s, b) => s + b.pct, 0), 0);
});

test("estado de los fiados: lo vencido delante, y cada nombre con su importe y su porcentaje", () => {
  const list = [e("a", "c1", "fiado", 60, "2026-11-01T15:00:00Z", "2026-11-05"), e("b", "c1", "fiado", 30, "2026-11-02T15:00:00Z", "2026-12-30"), e("c", "c1", "pago", 10, "2026-11-03T15:00:00Z")];
  const client = { id: "c1", name: "Ana", created_at: "2026-09-01T00:00:00Z", ...computeClientStats(list, TODAY) };
  const { breakdown } = buildReport({ clients: [client], entries: list, names: { c1: "Ana" }, from: "2026-11-01", to: TODAY, today: TODAY });
  assert.deepEqual(breakdown, [{ key: "Overdue", amount: 50, pct: 56 }, { key: "Pending", amount: 30, pct: 33 }, { key: "Paid", amount: 10, pct: 11 }]);
});

test("filtros por cliente y por estado", () => {
  const clients = mkClients();
  assert.equal(allowedClientIds(clients, "all"), null);
  assert.deepEqual([...allowedClientIds(clients, "client:c2")], ["c2"]);
  const r = report("2026-10-01", "2026-11-14", { filter: "client:c2" });
  assert.equal(r.cards.customers, 1);
  assert.equal(r.cards.activeCredit, 25);
});

test("porcentajes suman 100 y percentChange maneja cero", () => {
  assert.equal(percentages([1, 1, 1]).reduce((a, b) => a + b, 0), 100);
  assert.deepEqual(percentages([0, 0]), [0, 0]);
  assert.equal(percentChange(5, 0).label, "New");
  assert.equal(percentChange(0, 0).label, "No change");
  assert.equal(percentChange(110, 100).label, "+10%");
});

test("paginación", () => {
  const rows = Array.from({ length: 23 }, (_, i) => i);
  assert.equal(paginate(rows, 3).items.length, 3);
  assert.equal(paginate(rows, 99).page, 3);
  assert.equal(paginate([], 1).from, 0);
});

// --- El archivo que se descarga: tiene que decir lo mismo que la pantalla
const names = { c1: "Ana", c2: "Ana", c3: "Zoila", c9: "Archivado" };
const named = (extra = {}) => buildReport({ clients: mkClients().map((c) => ({ ...c, name: names[c.id] })), entries, names, from: "2026-11-01", to: TODAY, today: TODAY, ...extra });
const v = (cell) => (cell && typeof cell === "object" ? cell.v : cell);

test("archivo: quién te debe suma lo del resumen, y fiado y abono van en columnas separadas", () => {
  const tables = reportTables(named(), { language: "es", store: "Tienda", now: new Date("2026-11-15T02:00:00Z"), sync: { readAt: "2026-11-14T15:00:00Z", unsent: 2, rejected: 0 } });
  assert.equal(tables.owedTitle, "Te deben al 14/11/2026");
  assert.deepEqual(tables.debtors, [{ name: "Ana", overdue: 25, balance: 25 }, { name: "Ana (2)", overdue: 0, balance: 25 }]);
  assert.deepEqual(tables.rows.map((r) => [r.name, r.credit, r.payment, r.due]), [["Ana", null, 5, null], ["Ana (2)", 25, null, "2026-11-25"]]);
  assert.ok(tables.info.some(([label, value]) => label === "Datos al" && value.includes("14 de noviembre")));
  assert.ok(tables.info.some(([label, value]) => label.startsWith("Cambios de este teléfono") && value === "2"));
  const [, debtors, moves] = reportSheets(tables).map((s) => s.rows.slice(1).map((r) => r.map(v)));
  assert.equal(debtors.reduce((s, r) => s + r[2], 0), 50);
  assert.deepEqual(moves.map((r) => [r[4], r[5]]), [[null, 5], [25, null]]);
  const xml = new TextDecoder().decode(buildXlsx(reportSheets(tables)));
  assert.match(xml, /<worksheet[^>]*><sheetPr><pageSetUpPr fitToPage="1"\/><\/sheetPr><sheetViews>/);
  assert.match(xml, /<autoFilter[^>]*\/><pageSetup [^>]*\/><\/worksheet>/);
});

test("archivo: el homónimo conserva su nombre aunque se filtre, y si algo no cuadra no hay archivo", () => {
  assert.equal(reportTables(named({ filter: "client:c2" }), { language: "es" }).debtors[0].name, "Ana (2)");
  assert.equal(reportTables(named({ filter: "status:On Time" }), { language: "en" }).debtors.length, 0);
  const wrong = named();
  wrong.cards.activeCredit += 0.01;
  assert.throws(() => reportTables(wrong), { message: MISMATCH });
  const less = named();
  less.rows.pop();
  assert.throws(() => reportTables(less), { message: MISMATCH });
});

test("archivo: «Datos al» es la lectura más antigua entre la copia del teléfono y la pantalla", () => {
  const ten = Date.parse("2026-11-14T15:00:00Z");
  assert.equal(oldestRead("2026-11-14T15:05:00Z", ten), ten);
  assert.equal(oldestRead("2026-11-14T14:00:00Z", ten), Date.parse("2026-11-14T14:00:00Z"));
  assert.equal(oldestRead(null, ten), ten);
  assert.equal(oldestRead(undefined, 0), null);
});

test("archivo PDF: un importe de siete cifras no pisa la columna de al lado", () => {
  const list = [e("a", "c1", "fiado", 1000000, "2026-11-10T15:00:00Z", "2026-11-25"), e("b", "c1", "pago", 1000000, "2026-11-11T15:00:00Z")];
  const client = { id: "c1", name: "Ana", created_at: "2026-09-01T00:00:00Z", ...computeClientStats(list, TODAY) };
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const lines = new Map();
  const text = doc.text.bind(doc);
  doc.text = (value, x, y) => {
    lines.set(y, [...(lines.get(y) ?? []), [x, x + doc.getTextWidth(value), value]]);
    return text(value, x, y);
  };
  drawReportPdf(doc, reportTables(buildReport({ clients: [client], entries: list, names: { c1: "Ana" }, from: "2026-11-01", to: TODAY, today: TODAY }), { language: "es" }));
  for (const line of lines.values()) {
    line.sort((a, b) => a[0] - b[0]);
    line.slice(1).forEach((part, i) => assert.ok(part[0] >= line[i][1], `${line[i][2]} pisa ${part[2]}`));
  }
});

test("archivo PDF: vacío, un movimiento y 500, con textos largos, sin salirse de la página", () => {
  const page = { width: 612, height: 792 };
  for (const count of [0, 1, 500]) {
    const list = Array.from({ length: count }, (_, i) => ({ ...e(`x${i}`, "c1", "fiado", 1.1, "2026-11-10T15:00:00Z", "2026-11-25"), description: i % 3 ? "Arroz" : "Sin-espacios".repeat(20) }));
    const client = { id: "c1", name: "Un nombre larguísimo ".repeat(6), created_at: "2026-09-01T00:00:00Z", ...computeClientStats(list, TODAY) };
    const report = buildReport({ clients: [client], entries: list, names: { c1: client.name }, from: "2026-11-01", to: TODAY, today: TODAY });
    const doc = new jsPDF({ unit: "pt", format: "letter" });
    const drawn = [];
    const text = doc.text.bind(doc);
    doc.text = (value, x, y, ...rest) => {
      drawn.push(value);
      assert.ok(x >= 40 && x + doc.getTextWidth(value) <= page.width - 39 && y > 0 && y < page.height - 20, `${value} en ${x},${y}`);
      return text(value, x, y, ...rest);
    };
    drawReportPdf(doc, reportTables(report, { language: "es" }));
    assert.equal(drawn.filter((value) => value === "10/11/2026").length, count);
    assert.ok(count < 500 ? doc.getNumberOfPages() === 1 : doc.getNumberOfPages() > 10);
  }
});

test("exportación de informes en chino conserva saldos, nombres y descripciones del comerciante", () => {
  const mixed = entries.map((row, index) => index === 2 ? { ...row, description: "Rice 5 lb" } : row); // November movement inside the report range.
  const tables = reportTables(named({ entries: mixed }), { language: "zh-Hans", store: "Minisúper Sol", now: new Date("2026-11-15T02:00:00Z") });
  assert.equal(tables.locale, "zh-CN");
  assert.equal(tables.text.title, "店铺经营报表");
  assert.equal(tables.text.status.Pending, "待收款");
  assert.equal(tables.text.status.Overdue, "已逾期");
  assert.ok(tables.owedTitle.includes("待收欠款"));
  assert.ok(tables.rows.some((row) => row.description === "Rice 5 lb"));
  assert.ok(tables.rows.some((row) => row.description === "收款"));
  assert.equal(tables.rows.reduce((sum, row) => sum + (row.credit || 0), 0), 25);
  assert.equal(tables.rows.reduce((sum, row) => sum + (row.payment || 0), 0), 5);
  const xml = new TextDecoder().decode(buildXlsx(reportSheets(tables)));
  assert.ok(xml.includes("店铺经营报表"));
  assert.ok(xml.includes("交易明细"));
  assert.equal(reportSheets(tables)[2].rows[1][0].s, 6, "el Excel simplificado usa fecha año/mes/día");

});

test("exportación de informes en chino tradicional conserva etiquetas y saldos", () => {
  const tables = reportTables(named({ entries }), { language: "zh-Hant-TW", store: "Minisúper Sol", now: new Date("2026-11-15T02:00:00Z") });
  assert.equal(tables.locale, "zh-TW");
  assert.equal(tables.text.title, "店鋪營運報表");
  assert.equal(tables.text.status.Pending, "待收款");
  assert.equal(tables.text.status.Overdue, "已逾期");
  assert.ok(tables.owedTitle.includes("待收欠款"));
  assert.ok(tables.rows.some((row) => row.description === "收款"));
  assert.equal(tables.rows.reduce((sum, row) => sum + (row.credit || 0), 0), 25);
  assert.equal(tables.rows.reduce((sum, row) => sum + (row.payment || 0), 0), 5);
  const xml = new TextDecoder().decode(buildXlsx(reportSheets(tables)));
  assert.ok(xml.includes("店鋪營運報表"));
  assert.ok(xml.includes("交易明細"));
  assert.equal(reportSheets(tables)[2].rows[1][0].s, 6, "el Excel tradicional usa fecha año/mes/día");
});

test("el PDF usa fuentes CJK regionales para simplificado y tradicional", () => {
  const anterior = globalThis.document;
  const fuentes = [];
  const contexto = {
    font: "",
    measureText(value) { fuentes.push(this.font); return { width: Array.from(value).length * 8 }; },
    fillText() {},
  };
  globalThis.document = { createElement: () => ({ getContext: () => contexto, toDataURL: () => "data:image/png;base64,AA==" }) };
  try {
    for (const [language, expected] of [["zh-Hans", "Noto Sans CJK SC"], ["zh-Hant-TW", "Noto Sans CJK TC"]]) {
      fuentes.length = 0;
      const tables = reportTables(named({ entries }), { language, store: "店铺名称" });
      const doc = new jsPDF({ unit: "pt", format: "letter" });
      doc.addImage = () => {};
      drawReportPdf(doc, tables);
      assert.ok(fuentes.some((font) => font.includes(expected)), language + ": selecciona la familia CJK correcta");
    }
  } finally {
    if (anterior === undefined) delete globalThis.document;
    else globalThis.document = anterior;
  }
});
test("Excel calcula el ancho visual de columnas chinas y conserva las latinas", () => {
  const xml = new TextDecoder().decode(buildXlsx([{
    name: "Anchos",
    rows: [["Name", "客户姓名及地址"], ["A customer name", "陈美玲"]],
  }]));
  const widths = xml.split('<col min="').slice(1)
    .map((column) => Number(column.split('width="')[1].split('"')[0]));
  assert.deepEqual(widths, [17, 16], "las columnas CJK cuentan dos unidades por ideograma; las latinas mantienen su ancho");
});

test("las fechas de los informes chinos usan año/mes/día sin cambiar español e inglés", () => {
  assert.equal(longYmd("2026-12-25", "zh-CN"), "2026/12/25");
  assert.equal(longYmd("2026-12-25", "zh-TW"), "2026/12/25");
  assert.equal(longYmd("2026-12-25", "es-PA"), "25/12/2026");
  assert.equal(longYmd("2026-12-25", "en-GB"), "25/12/2026");
});
