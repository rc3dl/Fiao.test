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


test("Perfil: todas las etiquetas, ayudas y errores de exportación están en copy para los cuatro idiomas", () => {
  const keys = [
    "Your store",
    "Business information",
    "Account",
    "Full name",
    "Store name",
    "Appears in the reminders you send to your customers.",
    "Phone",
    "RUC / ID",
    "Store location (optional)",
    "Fill in whichever details you have to identify your store's location.",
    "Street or avenue",
    "Corregimiento",
    "District",
    "Province",
    "Store, plaza or additional reference",
    "Saving...",
    "Save changes",
    "You have unsaved changes.",
    "Credit rules",
    "These rules apply to all your customers when you register credit.",
    "Loading your rules...",
    "Could not load your rules:",
    "Default credit limit (B/.)",
    "Enter a number.",
    "Customers without their own limit can owe up to {amount}.",
    "Days to pay",
    "Used when you register a credit without choosing a due date.",
    "Automatic blocking",
    "Stop new credit when it would take a customer over their limit.",
    "Save rules",
    "Business information saved.",
    "Credit rules saved.",
    "Email",
    "Notifications",
    "Bell alerts for overdue accounts and low stock.",
    "Could not save:",
    "Guided tour",
    "The essentials in about two minutes.",
    "Start tour",
    "Log out",
    "Save my notebook",
    "An Excel file with your customers, what each one owes, every fiado and payment, and your products.",
    "It contains names and debts: keep it where only you can see it. It's for reading and keeping, not for loading the account again. If another phone has unsent changes, sync it first: they won't be in the file.",
    "Include phone numbers",
    "Whoever gets the file will see your customers' numbers.",
    "The numbers saved for each customer stay out. Any number you typed in a name or a description still shows.",
    "Preparing...",
    "Save or share my notebook",
    "Download my notebook",
    "Choose where to keep it. The debts in the file add up to {amount}.",
    "Notebook downloaded. The debts in the file add up to {amount}.",
    "Could not create the file. Try again.",
    "Try again",
    "Full name is too long (maximum {count} characters).",
    "Store name is too long (maximum {count} characters).",
    "Phone is too long (maximum {count} characters).",
    "RUC / ID is too long (maximum {count} characters).",
    "Street or avenue is too long (maximum {count} characters).",
    "Corregimiento is too long (maximum {count} characters).",
    "District is too long (maximum {count} characters).",
    "Province is too long (maximum {count} characters).",
    "Additional address reference is too long (maximum {count} characters).",
    "Use only numbers, spaces, + ( ) or -.",
    "Phone must have between 7 and 15 digits.",
    "The credit limit must be a number (for example 100).",
    "That credit limit is too high (maximum B/. 100,000).",
    "Days to pay must be a whole number from 1 to 365."
  ];
  // Inglés usa las propias claves como texto fuente y no necesita duplicarlas en copy.
  for (const language of ["es", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      const value = translations[language].copy[key];
      assert.equal(typeof value, "string", language + ": " + key);
      assert.deepEqual(placeholders(value), placeholders(key), language + ": " + key);
    }
  }
  assert.equal(translations["zh-Hans"].copy.Account, "账户");
  assert.equal(translations["zh-Hant-TW"].copy.Account, "帳戶");
  assert.equal(translations["zh-Hans"].copy.Notifications, "通知");
  assert.equal(translations["zh-Hant-TW"].copy.Notifications, "通知");
  assert.match(translations["zh-Hans"].copy.Corregimiento, /巴拿马行政区/);
  assert.match(translations["zh-Hant-TW"].copy.Corregimiento, /巴拿馬行政區/);
  assert.doesNotMatch(translations["zh-Hant-TW"].copy.Corregimiento, /División administrativa|No sustituirla|barrio genérico/);
});
