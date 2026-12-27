import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readEntries = (xml) => {
  const entries = new Map();
  const expression = /<(string|plurals)\s+name="([^"]+)"([^>]*)>([\s\S]*?)<\/\1>/g;
  for (const match of xml.matchAll(expression)) {
    const [, type, id, attributes, body] = match;
    if (attributes.includes('translatable="false"')) continue;
    entries.set(id, body);
  }
  return entries;
};

const formatSpecifiers = (value) => [...new Set([...value.matchAll(/%(?:\d+\$)?[sdif]/g)].map((match) => match[0]))].sort();

test("los recursos Android chinos conservan todos los IDs traducibles y marcadores", async () => {
  const source = readEntries(await readFile(new URL("../android/app/src/main/res/values/strings.xml", import.meta.url), "utf8"));
  const simplified = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8"));
  const traditional = readEntries(await readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8"));
  assert.equal(source.size, 61);
  for (const [language, entries] of [["zh-Hans", simplified], ["zh-Hant-TW", traditional]]) {
    assert.deepEqual([...entries.keys()].sort(), [...source.keys()].sort(), language + " IDs");
    for (const [id, original] of source) {
      assert.deepEqual(formatSpecifiers(entries.get(id)), formatSpecifiers(original), language + ": " + id);
    }
  }
});
