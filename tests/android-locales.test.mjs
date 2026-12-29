import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readEntries = (xml) => {
  const entries = new Map();
  const expression = /<(string|plurals)\s+name="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g;
  for (const match of xml.matchAll(expression)) {
    const [, , id, attributes, body] = match;
    if (attributes.includes('translatable="false"')) continue;
    entries.set(id, body);
  }
  return entries;
};

const formatSpecifiers = (value) =>
  [...new Set([...value.matchAll(/%(?:\d+\$)?[sdif]/g)].map((match) => match[0]))].sort();

test("los recursos Android chinos conservan los 61 IDs traducibles y los marcadores", async () => {
  const source = readEntries(await readFile(new URL("../android/app/src/main/res/values/strings.xml", import.meta.url), "utf8"));
  const simplified = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8"));
  const traditional = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8"));
  assert.equal(source.size, 61);
  for (const [language, locale] of [["zh-Hans", simplified], ["zh-Hant-TW", traditional]]) {
    assert.deepEqual([...locale.keys()].sort(), [...source.keys()].sort(), language + " resource IDs");
    for (const [id, original] of source) {
      assert.deepEqual(formatSpecifiers(locale.get(id)), formatSpecifiers(original), language + ": " + id);
    }
  }
});

test("el widget de resumen de hoy usa el mismo nombre chino que las notas de versión", async () => {
  const hans = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8");
  const hant = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8");
  assert.match(hans, /name="widget_dia_nombre">今日概览</);
  assert.match(hant, /name="widget_dia_nombre">今日概覽</);
});

test("los errores de instalación tradicional usan frases naturales en taiwanés", async () => {
  const xml = await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8");
  assert.match(xml, /此版本需要較新版的 Android 系統。/);
  assert.match(xml, /此檔案的版本並未高於目前版本，因此不會安裝。/);
  assert.doesNotMatch(xml, /此版本需要較新版本/);
});
