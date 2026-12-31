import test from "node:test";
import assert from "node:assert/strict";
import { releaseNotes } from "../src/native/releaseNotes.js";

const release = (version_name, extras = {}) => ({
  version_name,
  notes_es: "Notas en español.",
  notes_en: "English release notes.",
  ...extras,
});

test("las notas publicadas tienen traducción simplificada y tradicional", () => {
  const versions = ["1.0.12", "1.0.11", "1.0.10", "1.0.9", "1.0.8", "1.0.7", "1.0.5", "1.0.4", "1.0.3", "1.0.2", "1.0.1", "1.0.0"];
  for (const version of versions) {
    const source = release(version);
    assert.match(releaseNotes(source, "zh-Hans"), /[\u4e00-\u9fff]/, version);
    assert.match(releaseNotes(source, "zh-Hant-TW"), /[\u4e00-\u9fff]/, version);
    assert.doesNotMatch(releaseNotes(source, "zh-Hans"), /English release notes/);
    assert.doesNotMatch(releaseNotes(source, "zh-Hant-TW"), /English release notes/);
  }
});

test("respeta campos chinos futuros sin depender de un cambio inmediato de esquema", () => {
  assert.equal(releaseNotes(release("9.9.9", { notes_zh_hans: "简体备注" }), "zh-Hans"), "简体备注");
  assert.equal(releaseNotes(release("9.9.9", { notes_zh_hant: "繁體備註" }), "zh-Hant-TW"), "繁體備註");
});

test("una versión futura sin nota traducida usa fallback en el locale pedido", () => {
  assert.equal(releaseNotes(release("9.9.9"), "zh-Hans"), "此版本包含 FIA'O 的更新。你的数据会保留。");
  assert.equal(releaseNotes(release("9.9.9"), "zh-Hant-TW"), "此版本包含 FIA'O 的更新。你的資料會保留。");
});

test("español e inglés conservan las notas publicadas originales", () => {
  assert.equal(releaseNotes(release("1.0.11"), "es"), "Notas en español.");
  assert.equal(releaseNotes(release("1.0.11"), "en"), "English release notes.");
});

test("la nota 1.0.11 usa el nombre localizado y exacto del widget de vista general", () => {
  assert.match(releaseNotes(release("1.0.11"), "zh-Hans"), /今日概览/);
  assert.match(releaseNotes(release("1.0.11"), "zh-Hant-TW"), /今日概覽/);
  assert.doesNotMatch(releaseNotes(release("1.0.11"), "zh-Hans"), /今日经营/);
  assert.doesNotMatch(releaseNotes(release("1.0.11"), "zh-Hant-TW"), /今日營運/);
});


test("nota simplificada nombra correctamente los widgets de pantalla de inicio", () => {
  for (const version of ["1.0.11", "1.0.8"]) {
    const text = releaseNotes(release(version), "zh-Hans");
    assert.match(text, /主屏幕小组件/);
    assert.doesNotMatch(text, /桌面小工具/);
  }
});

test("la nota 1.0.11 usa los nombres exactos de los tres widgets en chino", () => {
  assert.match(releaseNotes(release("1.0.11"), "zh-Hans"), /“快速记账”、“待收款项”和“今日概览”/);
  assert.match(releaseNotes(release("1.0.11"), "zh-Hant-TW"), /「快速記帳」、「待收款項」和「今日概覽」/);
});

test("la nota tradicional usa una redacción más natural para la página de inicio", () => {
  assert.match(releaseNotes(release("1.0.10"), "zh-Hant-TW"), /更清晰的首頁與歷史紀錄/);
  assert.doesNotMatch(releaseNotes(release("1.0.10"), "zh-Hant-TW"), /更清楚的首頁和歷史紀錄/);
});
