import test from "node:test";
import assert from "node:assert/strict";
import { getLanguageMetadata } from "../src/lib/languageMetadata.js";

test("los cuatro idiomas tienen metadatos completos y localizados", () => {
  for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
    const meta = getLanguageMetadata(language);
    for (const key of ["title", "description", "ogTitle", "ogDescription", "ogLocale"]) {
      assert.equal(typeof meta[key], "string");
      assert.ok(meta[key].length > 0, language + "." + key);
    }
  }
  assert.match(getLanguageMetadata("zh-Hans").title, /轻松管理/);
  assert.match(getLanguageMetadata("zh-Hant-TW").title, /輕鬆管理/);
});

test("un locale desconocido vuelve a los metadatos españoles", () => {
  assert.deepEqual(getLanguageMetadata("fr"), getLanguageMetadata("es"));
});
