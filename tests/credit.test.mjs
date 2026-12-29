import test from "node:test";
import assert from "node:assert/strict";
import { widgetTotals, computeClientStats, annotateEntries, summarize, parseAmount, parseLimit, checkFiado, checkPayment, addDays, effectiveLimit, rankDebtors, collectGroups, collectTitle, pendingFor, alsoDueToday, reminderLabel, findTwin, accountText, receiptText, reminderText, waLink, lastEntry } from "../src/lib/credit.js";

const f = (id, amount, created_at, due_date) => ({ id, kind: "fiado", amount, created_at, due_date });
const p = (id, amount, created_at) => ({ id, kind: "pago", amount, created_at, due_date: null });
const TODAY = "2026-11-14";

test("FIFO: pago parcial cubre el fiado más viejo y parte del siguiente", () => {
  const entries = [f("a", 10, "2026-10-01T15:00:00Z", "2026-10-16"), f("b", 20, "2026-10-05T15:00:00Z", "2026-11-20"), p("p1", 15, "2026-10-10T15:00:00Z")];
  const s = computeClientStats(entries, TODAY);
  assert.equal(s.balance, 15);
  assert.equal(s.overdue, 0, "el fiado vencido (a) quedó cubierto; b aún no vence");
  assert.equal(s.status, "Pending");
  const rows = annotateEntries(entries, TODAY);
  assert.equal(rows.find((r) => r.id === "a").status, "Paid");
  assert.equal(rows.find((r) => r.id === "b").status, "Pending");
});

test("pago que cubre exactamente un fiado; vencido solo lo que queda sin pagar", () => {
  const entries = [f("a", 10, "2026-10-01T15:00:00Z", "2026-10-16"), f("b", 5, "2026-10-02T15:00:00Z", "2026-10-17"), p("p", 10, "2026-10-03T15:00:00Z")];
  const s = computeClientStats(entries, TODAY);
  assert.equal(s.balance, 5);
  assert.equal(s.overdue, 5);
  assert.equal(s.status, "Overdue");
});

test("cliente sin movimientos y saldo en cero", () => {
  assert.deepEqual(computeClientStats([], TODAY), { balance: 0, overdue: 0, purchases: 0, status: "On Time", oldestPendingDate: null, daysPending: 0, daysOverdue: 0, dueToday: 0, daysToDue: null });
  assert.equal(computeClientStats([f("a", 5, "2026-11-01T15:00:00Z", "2026-11-20"), p("p", 5, "2026-11-02T15:00:00Z")], TODAY).status, "On Time");
});

test("centavos sin errores de coma flotante", () => {
  const s = computeClientStats([f("a", 0.1, "2026-11-01T15:00:00Z", "2026-12-01"), f("b", 0.2, "2026-11-02T15:00:00Z", "2026-12-01"), p("p", 0.1, "2026-11-03T15:00:00Z")], TODAY);
  assert.equal(s.balance, 0.2);
  assert.equal(computeClientStats([f("a", 0.01, "2026-11-01T15:00:00Z", "2026-12-01")], TODAY).balance, 0.01);
});

test("fiado vencido exactamente hoy no cuenta como vencido (vence mañana)", () => {
  assert.equal(computeClientStats([f("a", 5, "2026-11-01T15:00:00Z", TODAY)], TODAY).overdue, 0);
  assert.equal(computeClientStats([f("a", 5, "2026-11-01T15:00:00Z", "2026-11-13")], TODAY).overdue, 5);
});

test("pagos del día usan la fecha de Panamá, no la de UTC", () => {
  const clients = [{ balance: 0, status: "On Time" }];
  const entries = [p("p1", 7, "2026-11-15T03:30:00Z"), p("p2", 3, "2026-11-15T05:00:00Z")]; // 22:30 del 14 (Panamá) y 00:00 del 15
  assert.equal(summarize(clients, entries, "2026-11-14").paymentsToday, 7);
  assert.equal(summarize(clients, entries, "2026-11-15").paymentsToday, 3);
});

test("parseAmount: formatos de Panamá y entradas inválidas", () => {
  assert.equal(parseAmount("12,50"), 12.5);
  assert.equal(parseAmount("B/. 12.5"), 12.5);
  assert.equal(parseAmount("0.01"), 0.01);
  for (const bad of ["", "abc", "-1", "1.2.3", "1e3", null]) assert.ok(Number.isNaN(parseAmount(bad)), String(bad));
});

test("parseLimit: vacío = null, acepta coma, rechaza negativos, texto y excesos", () => {
  assert.equal(parseLimit(""), null);
  assert.equal(parseLimit("  "), null);
  assert.equal(parseLimit("50,5"), 50.5);
  assert.equal(parseLimit("0"), 0);
  for (const bad of ["-5", "abc", "1e9", "100000000"]) assert.ok(Number.isNaN(parseLimit(bad)), bad);
});

test("límites y pagos: bloqueo exacto en el límite y pago mayor a la deuda", () => {
  assert.equal(checkFiado({ amount: 10, balance: 90, limit: 100, autoBlock: true }), "");
  assert.match(checkFiado({ amount: 10.01, balance: 90, limit: 100, autoBlock: true }), /Blocked/);
  assert.equal(checkFiado({ amount: 500, balance: 90, limit: 100, autoBlock: false }), "");
  assert.match(checkFiado({ amount: 0, balance: 0, limit: 100, autoBlock: true }), /greater than 0/);
  assert.equal(checkPayment({ amount: 5, balance: 5 }), "");
  assert.match(checkPayment({ amount: 5.01, balance: 5 }), /higher than the debt/);
  assert.match(checkPayment({ amount: 1, balance: 0 }), /no debt/);
  assert.equal(effectiveLimit({ credit_limit: 0 }, { default_credit_limit: 100 }), 0, "límite 0 es válido y no cae al del negocio");
  assert.equal(effectiveLimit({ credit_limit: null }, { default_credit_limit: 100 }), 100);
});

const say = (text, vars = {}) => text.replace(/\{(\w+)\}/g, (_, k) => String(vars[k]).replace("\u00a0", " "));
const owes = (id, due, amount = 10) => ({ id, name: id, ...computeClientStats([f(id, amount, "2026-10-20T15:00:00Z", due)], TODAY) });

test("hoy toca cobrar: ayer, hoy, mañana, en 7 y en 8 días, y al cambiar de mes", () => {
  const cases = [["2026-11-13", "late", "1 day late · B/. 10.00"], ["2026-10-31", "late", "14 days late · B/. 10.00"], [TODAY, "today", "Due today"],
    ["2026-11-15", "week", "Due tomorrow"], ["2026-11-21", "week", "Due in 7 days"], ["2026-11-22", "later", "Due in 8 days"], ["2026-12-01", "later", "Due in 17 days"], [null, "later", "Pending for 25 days"]];
  for (const [due, key, text] of cases) {
    const client = owes("a", due);
    assert.equal(collectGroups([client])[0].key, key, `${due}`);
    assert.equal(pendingFor(client, say), text);
  }
});

test("hoy toca cobrar: cuenta solo lo que falta por pagar, y el atraso desde la fecha límite más antigua", () => {
  const paid = computeClientStats([f("a", 10, "2026-10-01T15:00:00Z", "2026-10-16"), f("b", 5, "2026-10-20T15:00:00Z", TODAY), p("p", 12, "2026-10-25T15:00:00Z")], TODAY);
  assert.deepEqual([paid.daysOverdue, paid.dueToday, paid.daysToDue, paid.balance], [0, 3, 0, 3]);
  const mixed = computeClientStats([f("a", 10, "2026-10-01T15:00:00Z", "2026-11-12"), f("b", 5, "2026-10-02T15:00:00Z", "2026-11-04"), f("c", 1, "2026-10-03T15:00:00Z", TODAY)], TODAY);
  assert.deepEqual([mixed.daysOverdue, mixed.overdue, mixed.dueToday], [10, 15, 1]);
  assert.equal(pendingFor(mixed, say), "10 days late · B/. 15.00");
  assert.equal(pendingFor(mixed, say, true), "10 days · B/. 15.00");
  assert.equal(alsoDueToday(mixed, say), "B/. 1.00 due today");
  assert.equal(pendingFor(computeClientStats([f("a", 4, "2026-11-01T15:00:00Z", TODAY), f("b", 6, "2026-11-02T15:00:00Z", "2026-11-30")], TODAY), say), "B/. 4.00 due today");
});

test("hoy toca cobrar: orden de los grupos, y muchos atrasados no tapan lo que vence hoy", () => {
  const list = [owes("lejos", "2026-12-20", 90), owes("jueves", "2026-11-19", 50), owes("lunes", "2026-11-16", 1), owes("hoy", TODAY), owes("nada", TODAY, 0),
    ...[1, 2, 3, 4].map((n) => owes(`tarde${n}`, "2026-11-01", n))];
  const ranked = rankDebtors(list);
  assert.deepEqual(ranked.map((c) => c.id), ["tarde4", "tarde3", "tarde2", "tarde1", "hoy", "lunes", "jueves", "lejos"]);
  const groups = collectGroups(ranked);
  assert.deepEqual(groups.map((g) => [g.key, g.count, g.clients.length]), [["late", 4, 3], ["today", 1, 1], ["week", 2, 2], ["later", 1, 1]]);
  assert.equal(collectTitle(groups), "Collect today");
  assert.equal(collectTitle(collectGroups([owes("lejos", "2026-12-20")])), "Who to collect");
});

test("el último recordatorio se cuenta en días de Panamá", () => {
  assert.equal(reminderLabel(undefined, say, TODAY), "");
  assert.equal(reminderLabel("2026-11-15T04:30:00Z", say, TODAY), "You opened WhatsApp today", "en Panamá aún es 14");
  assert.equal(reminderLabel("2026-11-14T04:30:00Z", say, TODAY), "You opened WhatsApp yesterday");
  assert.equal(reminderLabel("2026-11-11T15:00:00Z", say, TODAY), "You opened WhatsApp 3 days ago");
});

test("cuenta por WhatsApp: los renglones suman el total, y lo anterior a los cinco últimos va en un saldo", () => {
  const row = (n, kind, amount, description) => ({ id: String(n), kind, amount, description, created_at: `2026-11-0${n}T15:00:00Z` });
  const say = (text) => ({ "Partial payment": "Pago parcial", "Credit sale": "Venta fiada" })[text] ?? text;
  const make = (entries, balance = computeClientStats(entries).balance) => accountText({ name: "Rosa Pérez", balance, entries, store: "Tienda", language: "es", locale: "es-PA", t: say });
  const cents = (line) => (line.includes("−") ? -1 : 1) * Math.round(Number(line.split("B/. ")[1].replace(",", "")) * 100);
  const five = [row(1, "fiado", 0.1, "Pan & café 100% #1"), row(2, "fiado", 0.2, "Dos\nlíneas"), row(3, "pago", 0.05, "Partial payment"), row(4, "fiado", 1450, null), row(5, "fiado", 3, "👨‍👩‍👧".repeat(70))];
  for (const entries of [five.slice(0, 1), five, [...five, row(6, "pago", 0.3, "Partial payment")], [...five, row(6, "fiado", 2, "x"), row(7, "pago", 1455.25, "Partial payment")]]) {
    const lines = make([...entries].reverse()).split("\n");
    const total = lines.findIndex((l) => l.startsWith("Total pendiente"));
    const rows = lines.slice(2, total - 1);
    assert.equal(rows.reduce((sum, l) => sum + cents(l), 0), cents(lines[total]), lines.join("|"));
    assert.equal(rows.some((l) => l.startsWith("Saldo anterior")), entries.length > 5);
    assert.ok(rows.length <= 6);
  }
  const text = make(five);
  assert.match(text, /Dos líneas: \+ B\/\. 0\.20/);
  assert.match(text, /Pago parcial: − B\/\. 0\.05/);
  assert.ok(text.includes(`${"👨‍👩‍👧".repeat(7)}…`), "un emoji no se parte");
  const link = waLink("6000-0001", text);
  assert.ok(waLink("6000-0001", make(five.map((e) => ({ ...e, description: "👨‍👩‍👧".repeat(70) })))).length < 2500, "el enlace no se dispara");
  assert.equal(new URL(link).searchParams.get("text"), text, "&, #, % y tildes llegan enteros");
  assert.equal(make(five, 1), "", "si no cuadra, no se manda");
  assert.equal(make([], 0), "");
  assert.equal(waLink("123", "hola"), "", "sin un teléfono válido no se abre");
});

test("constancia de un pago: importe, día en Panamá y lo que queda", () => {
  const entry = { id: "b", kind: "pago", amount: 10, created_at: "2026-11-15T04:30:00Z" };
  const make = (balance, language, locale) => receiptText({ name: "Rosa Pérez", entry, balance, store: "Tienda", language, locale });
  assert.match(make(15, "es", "es-PA"), /^Hola Rosa, recibimos tu pago de B\/\. 10\.00 el 14.NOV en Tienda\. Te quedan B\/\. 15\.00 por pagar\./);
  assert.match(make(0, "es", "es-PA"), /No debes nada/);
  assert.match(make(0, "en", "en-GB"), /^Hi Rosa, we received your payment of B\/\. 10\.00 on 14 NOV at Tienda\. You owe nothing now\./);
  assert.equal(lastEntry([entry, { ...entry, id: "a" }, { ...entry, id: "c", created_at: "2026-11-01T00:00:00Z" }]).id, "b");
});

test("cliente repetido: mismo nombre sin tildes o mismo teléfono con o sin 507; un teléfono vacío o a medias no cuenta", () => {
  const list = [{ id: "1", name: "María  Pérez", phone: "6000-0001" }, { id: "2", name: "Beto", phone: null }, { id: "3", name: "Caro", phone: "+507 6000 0003" }];
  const twin = (name, phone = "") => findTwin(list, { name, phone })?.id;
  assert.equal(twin("maria perez "), "1");
  assert.equal(twin("Otra", "+507 6000-0001"), "1");
  assert.equal(twin("Otra", "60000003"), "3");
  assert.equal(twin("Beto", "6000-0003"), "3", "el teléfono manda sobre el nombre");
  assert.equal(twin("Otra"), undefined);
  assert.equal(twin("Otra", "0003"), undefined);
  assert.equal(twin("María"), undefined);
});

test("addDays: cambio de mes, año y bisiesto", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("el resumen separa lo vencido de lo que aún está a tiempo, en centavos exactos", () => {
  const clients = [
    computeClientStats([f("a", 0.1, "2026-10-01T15:00:00Z", "2026-10-16"), f("b", 5, "2026-11-10T15:00:00Z", "2026-12-01")], TODAY),
    computeClientStats([f("c", 0.2, "2026-10-01T15:00:00Z", "2026-10-16")], TODAY),
  ];
  const s = summarize(clients, [], TODAY);
  assert.equal(s.outstanding, 5.3);
  assert.equal(s.overdue, 0.3);
  assert.equal(s.overdueCustomers, 2);
});

test("widgets: totales y recuentos del día al que pertenecen los datos, y ningún nombre", () => {
  const people = [
    { name: "Vencido y vence hoy", entries: [f("a", 10.1, "2026-10-01T15:00:00Z", "2026-10-16"), f("b", 5.2, "2026-11-01T15:00:00Z", TODAY), p("pa", 0.1, "2026-11-14T15:00:00Z")] },
    { name: "Solo vence hoy", entries: [f("c", 4, "2026-11-01T15:00:00Z", TODAY)] },
    { name: "Fiado hoy", entries: [f("d", 0.3, "2026-11-15T04:59:00Z", "2026-11-29")] }, // 23:59 del 14 en Panamá
    { name: "Mañana", entries: [f("e", 9, "2026-11-15T05:00:00Z", "2026-11-30")] }, // 00:00 del 15
    { name: "Saldado hoy", archived: true, entries: [f("g", 2, "2026-11-02T15:00:00Z", "2026-11-20"), p("pg", 2, "2026-11-14T16:00:00Z")] },
  ];
  const clients = people.map(({ name, entries }) => ({ name, ...computeClientStats(entries, TODAY) }));
  const entries = people.flatMap((c) => c.entries);
  const totals = widgetTotals(clients, entries, TODAY);
  assert.deepEqual(totals, { outstanding: 2850, overdue: 1000, day: TODAY, lateCount: 1, dueToday: 920, dueTodayCount: 2, collected: 210, issued: 30 });
  const panel = summarize(clients, entries, TODAY);
  assert.equal(totals.collected, Math.round(panel.paymentsToday * 100), "igual que «Pagos de hoy» del panel");
  assert.equal(totals.lateCount, panel.overdueCustomers);
});

test("recordatorio WhatsApp en chino simplificado y tradicional", () => {
  const simplified = reminderText({ name: "Li Wen", balance: 12.5, store: "Minisúper Sol", language: "zh-Hans" });
  const traditional = reminderText({ name: "Li Wen", balance: 12.5, store: "Minisúper Sol", language: "zh-Hant-TW" });
  assert.equal(simplified, "您好，提醒您：您在 Minisúper Sol 还有欠款，金额为 B/. 12.50。谢谢您！");
  assert.equal(traditional, "您好，提醒您：您在 Minisúper Sol 還有欠款，金額為 B/. 12.50。謝謝您！");
});

test("el estado de cuenta chino conserva las descripciones del comerciante y localiza los movimientos de FIA'O", () => {
  const entries = [
    { id: "f", kind: "fiado", amount: 10, created_at: "2026-12-01T15:00:00Z", description: "Rice 5 lb" },
    { id: "p", kind: "pago", amount: 3, created_at: "2026-12-02T15:00:00Z", description: "Payment" },
  ];
  const result = accountText({ name: "Li Wen", balance: 7, entries, store: "Minisúper Sol", language: "zh-Hans", locale: "zh-CN" });
  assert.ok(result.includes("Rice 5 lb"));
  assert.ok(result.includes("收款"));
  assert.ok(result.includes("尚欠金额：B/. 7.00"));
});

test("la constancia de pago está localizada en ambos chinos", () => {
  const entry = { id: "pay", kind: "pago", amount: 5, created_at: "2026-11-15T04:30:00Z" };
  const hans = receiptText({ name: "Li Wen", entry, balance: 2, store: "Minisúper Sol", language: "zh-Hans", locale: "zh-CN" });
  const hant = receiptText({ name: "Li Wen", entry, balance: 0, store: "Minisúper Sol", language: "zh-Hant-TW", locale: "zh-TW" });
  assert.ok(hans.includes("支付的款项 B/. 5.00 已收到。尚欠金额：B/. 2.00"));
  assert.ok(hant.includes("支付的款項 B/. 5.00 已收到。目前無欠款"));
});


test("el estado de cuenta chino limita descripciones largas sin exceder el enlace de WhatsApp", () => {
  const entries = Array.from({ length: 5 }, (_, index) => ({
    id: String(index),
    kind: "fiado",
    amount: 1,
    created_at: `2026-11-0${index + 1}T15:00:00Z`,
    description: "客户说明".repeat(20),
  }));
  const message = accountText({
    name: "Li Wen",
    balance: 5,
    entries,
    store: "本店",
    language: "zh-Hans",
    locale: "zh-CN",
  });
  const link = waLink("6000-0001", message);
  assert.ok(message.includes("客户说明"), "conserva el contenido de las descripciones");
  assert.ok(link.length < 2500, `el enlace conserva un tamaño manejable: ${link.length}`);
});
