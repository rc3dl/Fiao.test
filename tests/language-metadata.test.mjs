import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getLanguageMetadata, LANGUAGE_OPTIONS, SUPPORTED_LANGUAGES } from "../src/lib/languageMetadata.js";

test("los cuatro idiomas tienen metadatos completos y localizados", () => {
  for (const language of SUPPORTED_LANGUAGES) {
    const meta = getLanguageMetadata(language);
    for (const key of ["label", "locale", "title", "description", "ogTitle", "ogDescription", "ogLocale"]) {
      assert.equal(typeof meta[key], "string");
      assert.ok(meta[key].length > 0, language + "." + key);
    }
  }
  assert.match(getLanguageMetadata("zh-Hans").title, /轻松管理/);
  assert.match(getLanguageMetadata("zh-Hant-TW").title, /輕鬆管理/);
});

test("los selectores comparten el mismo catálogo de idiomas", () => {
  assert.deepEqual(LANGUAGE_OPTIONS.map(({ value }) => value), SUPPORTED_LANGUAGES);
  assert.equal(LANGUAGE_OPTIONS.find(({ value }) => value === "zh-Hant-TW").label, "繁體中文（台灣）");
  assert.equal(LANGUAGE_OPTIONS.find(({ value }) => value === "zh-Hant-TW").compactLabel, "繁體中文");
  assert.equal(getLanguageMetadata("zh-Hans").locale, "zh-CN");
  assert.equal(getLanguageMetadata("zh-Hant-TW").locale, "zh-TW");
});

test("un locale desconocido vuelve a los metadatos españoles", () => {
  assert.deepEqual(getLanguageMetadata("fr"), getLanguageMetadata("es"));
});


test("PageTitle conserva el título localizado de cada ruta", async () => {
  const [context, pageTitle] = await Promise.all([
    readFile(new URL("../src/contexts/LanguageContext.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/components/PageTitle.jsx", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(context, /document\.title\s*=/, "LanguageContext no debe sobrescribir el título de la ruta");
  assert.match(pageTitle, /document\.title = name \? name \+ " \| FIA'O" : metadata\.title/);
});
