import test from "node:test";
import assert from "node:assert/strict";
import { describeOp, conflictLines, conflictFieldLabel, formatConflictValue, timeAgo } from "../src/native/describeOp.js";

const money = (v) => `B/. ${v.toFixed(2)}`;

test("describe las operaciones en español e inglés", () => {
  assert.equal(describeOp({ type: "credit.fiado", payload: { amount: 12.5 } }, "es", money), "Fiado de B/. 12.50");
  assert.equal(describeOp({ type: "credit.pago", payload: { amount: 3 } }, "en", money), "Payment of B/. 3.00");
  assert.equal(describeOp({ type: "client.create", payload: { name: "Ana" } }, "es", money), "Nuevo cliente: Ana");
  assert.equal(describeOp({ type: "client.archive", payload: {}, before: { name: "Luis" } }, "es", money), "Cliente archivado: Luis");
  assert.equal(describeOp({ type: "algo.raro" }, "es", money), "algo.raro");
});

test("muestra solo los campos que cambian en un conflicto", () => {
  const lines = conflictLines({ payload: { name: "Mío", phone: "6000" }, server: { name: "Otro", phone: "6000" } });
  assert.deepEqual(lines, [{ field: "name", mine: "Mío", server: "Otro" }]);
});

test("tiempo relativo legible", () => {
  const now = Date.parse("2026-11-12T12:00:00Z");
  assert.equal(timeAgo(null, "es", now), null);
  assert.match(timeAgo("2026-11-12T11:55:00Z", "es", now), /5 minutos/);
  assert.match(timeAgo("2026-11-11T12:00:00Z", "en", now), /yesterday|1 day ago/);
});

test("las operaciones offline y el tiempo relativo tienen variantes chinas", () => {
  const op = { type: "credit.fiado", payload: { amount: 12.5, name: "Li Wen" } };
  assert.equal(describeOp(op, "zh-Hans", money), "登记赊账：B/. 12.50，客户：Li Wen");
  assert.equal(describeOp(op, "zh-Hant-TW", money), "登記賒帳：B/. 12.50，客戶：Li Wen");
  const now = Date.parse("2026-11-12T12:00:00Z");
  assert.equal(timeAgo("2026-11-11T12:00:00Z", "zh-Hans", now), "昨天");
  assert.equal(timeAgo("2026-11-11T12:00:00Z", "zh-Hant-TW", now), "昨天");
});


test("los conflictos muestran etiquetas legibles según el tipo de registro", () => {
  assert.equal(conflictFieldLabel("client_id", "credit.fiado"), "Customer");
  assert.equal(conflictFieldLabel("name", "client.update"), "Name");
  assert.equal(conflictFieldLabel("name", "product.update"), "Product name");
  assert.equal(conflictFieldLabel("min_stock", "product.update"), "Minimum stock");
  assert.equal(conflictFieldLabel("default_credit_limit", "profile.update"), "Default credit limit");
  assert.equal(conflictFieldLabel("some_future_field", "future.update"), "some future field");
});


test("los valores de conflicto se muestran localizados y los objetos se serializan", () => {
  assert.equal(formatConflictValue(true, (key) => key === "Enabled" ? "已启用" : key), "已启用");
  assert.equal(formatConflictValue(false, (key) => key === "Disabled" ? "已停用" : key), "已停用");
  assert.equal(formatConflictValue(null), "—");
  assert.equal(formatConflictValue({ auto_block: true }), '{"auto_block":true}');
});

test("el historial de sincronización distingue correctamente los registros archivados o retirados en chino", () => {
  assert.equal(describeOp({ type: "client.archive", payload: { name: "Li Wen" } }, "zh-Hans"), "已归档客户：Li Wen");
  assert.equal(describeOp({ type: "client.archive", payload: { name: "Li Wen" } }, "zh-Hant-TW"), "已封存客戶：Li Wen");
  assert.equal(describeOp({ type: "product.archive", payload: { name: "Rice" } }, "zh-Hans"), "已移除商品：Rice");
  assert.equal(describeOp({ type: "product.archive", payload: { name: "Rice" } }, "zh-Hant-TW"), "已移除商品：Rice");
});

test("las descripciones de crédito y recordatorio son frases naturales en ambos chinos", () => {
  assert.equal(describeOp({ type: "credit.fiado", payload: { amount: 12.5 } }, "zh-Hans", money), "登记赊账：B/. 12.50");
  assert.equal(describeOp({ type: "credit.fiado", payload: { amount: 12.5 } }, "zh-Hant-TW", money), "登記賒帳：B/. 12.50");
  assert.equal(describeOp({ type: "reminder.log", payload: { name: "Li Wen" } }, "zh-Hans"), "已打开 WhatsApp，准备发送提醒：Li Wen");
  assert.equal(describeOp({ type: "reminder.log", payload: { name: "Li Wen" } }, "zh-Hant-TW"), "已開啟 WhatsApp，準備傳送提醒：Li Wen");
});
