import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { translations } from "../src/lib/translations.js";
import { collectTexts } from "./support/uiTexts.mjs";

const { es } = translations;
const translated = (text) => typeof text.split(".").reduce((o, part) => o?.[part], es) === "string" || es.copy[text] !== undefined || es.copy[text.trim()] !== undefined;
const { texts, dynamic, sentences } = await collectTexts();

// Textos que son iguales en los dos idiomas o que no son para la persona.
const SAME = new Set(["", "ESP", "ENG", "×"]);

test("todo texto que pasa por t(...) tiene español", () => {
  assert.ok(texts.size > 200, "el analizador no encontró los textos");
  assert.deepEqual([...texts].filter(([text]) => !SAME.has(text) && !translated(text)).map(([text, file]) => `${file}: ${text}`), []);
});

test("los valores van como {marcadores}, no pegados a la frase", () => {
  assert.deepEqual(dynamic, []); // t(`Hola ${nombre}`) obliga a adivinar la traducción a partir del texto final
});

test("los mensajes de reglas y errores (src/lib, src/api, src/offline) tienen español", () => {
  const files = /^(lib\/(apiError|authLink|contact|credit|password|products|settings)|api\/(authClient|clientsApi|contactApi|creditApi|session|setupApi)|offline\/)/;
  assert.deepEqual([...sentences].filter(([text, file]) => files.test(file) && !translated(text)).map(([text, file]) => `${file}: ${text}`), []);
});

test("cada regla que responde la base de datos tiene español", async () => {
  const sql = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  const shape = (text) => text.replace(/\{\w+\}|%/g, "?");
  const known = new Set(Object.keys(es.copy).map(shape));
  const messages = [...sql.matchAll(/raise exception '([^']+)'|v_msg := '([^']+)'/g)].map((m) => m[1] || m[2]);
  assert.ok(messages.length > 15);
  assert.deepEqual([...new Set(messages)].filter((m) => !known.has(shape(m))), []);
});

test("las plantillas con {valores} conservan los mismos marcadores en español", () => {
  const marks = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join();
  for (const [en, spanish] of Object.entries(es.copy)) assert.equal(marks(spanish), marks(en), en);
});

test("secciones jerárquicas: mismas claves en español e inglés", () => {
  for (const group of ["nav", "common", "auth", "pages"]) {
    assert.deepEqual(Object.keys(es[group]).sort(), Object.keys(translations.en[group]).sort(), group);
  }
});

const placeholders = (text) => [...new Set([...String(text).matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();

test("los locales chinos cubren todas las claves del diccionario español y preservan marcadores", () => {
  const sourceKeys = Object.keys(es.copy);
  assert.ok(sourceKeys.length >= 619, "se mantiene el inventario base de 619 claves");
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    assert.ok(translations[language], language);
    for (const key of sourceKeys) {
      assert.equal(typeof translations[language].copy[key], "string", `${language}: ${key}`);
      assert.deepEqual(placeholders(translations[language].copy[key]), placeholders(key), `${language}: ${key}`);
    }
  }
});

test("los cuatro idiomas conservan la estructura jerárquica", () => {
  for (const language of ["en", "zh-Hans", "zh-Hant-TW"]) {
    for (const group of ["nav", "common", "auth", "pages"]) assert.deepEqual(Object.keys(translations[language][group]).sort(), Object.keys(es[group]).sort(), `${language}.${group}`);
  }
});

test("los textos auxiliares del diseño legal están traducidos en los cuatro idiomas", () => {
  const keys = ["Back to home", "About the project's status", "For support questions, sign in to your account and use the Contact section.", "Sign in."];
  for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) assert.equal(typeof translations[language].copy[key], "string", language + ": " + key);
  }
});

const hasLocaleText = (locale, text) => {
  const nested = text.split(".").reduce((value, part) => value?.[part], locale);
  return typeof nested === "string" || locale.copy?.[text] !== undefined || locale.copy?.[text.trim()] !== undefined;
};

test("todas las claves literales t() tienen traducción en chino simplificado y tradicional", () => {
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    const missing = [...texts]
      .filter(([text]) => !SAME.has(text) && !hasLocaleText(translations[language], text))
      .map(([text, file]) => file + ": " + text);
    assert.deepEqual(missing, [], language);
  }
});

test("los mensajes dinámicos de inventario, dirección y Google existen en los cuatro diccionarios", () => {
  const keys = [
    "Not enough stock of {name}: only {stock} available.",
    "{name} is sold in whole units: enter a whole number.",
    "Street or avenue is too long (maximum {count} characters).",
    "Corregimiento is too long (maximum {count} characters).",
    "District is too long (maximum {count} characters).",
    "Province is too long (maximum {count} characters).",
    "Additional address reference is too long (maximum {count} characters).",
    "Google did not return an ID token. Please try again."
  ];
  for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      assert.equal(typeof translations[language].copy[key], "string", language + ": " + key);
      assert.deepEqual(placeholders(translations[language].copy[key]), placeholders(key), language + ": " + key);
    }
  }
});
