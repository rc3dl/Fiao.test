// La práctica enseña lo esencial haciéndolo; cada pantalla responde sus propias dudas.
import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { enableTips, hasTip, removeTip, TIPS } from "../src/tour/tour.js";
import { debtOf, debtorsOf, ITEMS, PARTIAL_CENTS, practiceReducer, START, totalOf } from "../src/tour/practiceLogic.js";
import { PRACTICE_TEXTS } from "../src/tour/practiceTexts.js";
import { helpFor, PAGE_HELP } from "../src/tour/helpItems.js";
import { answerFor, PAGE_HELP_TEXTS } from "../src/tour/helpTexts.js";
import { translations } from "../src/lib/translations.js";

const HELP = Object.values(PAGE_HELP).flat();
const HANT_ONLY = /[後發業會應對還這該過進書見開關長變現話個們裡體頭實點條時務帳財貨筆錄認讓為與從來無網電門問寫車東買賣邊遠處聲聽觀萬專眾國經數線標備試雲傳設記論動區號圖頁給請沒學盡廣際簡轉張兒準養復園穩歡響隨團麵練習儲範鄰謝額庫減選幾內歸類戶單鈴鉛賒]/;
const HANS_ONLY = /[后发业会应对还这该过进书见开关长变现话个们里体头实点条时务账财货笔录认让为与从来无网电门问写车东买卖边远处声听观万专众国经数线标备试云传设记论动区号图页给请没学尽广际简转张儿准养复园稳欢响随团练习储范邻谢额库减选几内归类户单铃铅赊]/;
const flat = (value, path = "") => (typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => flat(v, `${path}.${k}`)) : [[path, typeof value === "function" ? value(1, 3) : value]]);
const play = (...actions) => actions.reduce(practiceReducer, START);

test("cada página ofrece pocas dudas, y las que no tienen ayuda abren la práctica", () => {
  for (const [path, items] of Object.entries(PAGE_HELP)) assert.ok(items.length >= 2 && items.length <= 5, path);
  assert.equal(new Set(HELP.map((item) => item.id)).size, HELP.length);
  assert.ok(helpFor("/dashboard", true).some((item) => item.id === "nav-menu"));
  assert.ok(!helpFor("/dashboard", false).some((item) => item.id === "nav-menu"));
  assert.deepEqual(helpFor("/privacy"), []);
});

test("la ayuda solo pulsa pestañas: nunca elige a un cliente ni guarda", () => {
  for (const { id, click } of HELP) if (click) assert.match(click, /^(credit|products)-tab-/, id);
});

test("todo lo que señala la ayuda existe en el código", async () => {
  const files = (await readdir(new URL("../src/", import.meta.url), { recursive: true })).filter((name) => name.endsWith(".jsx"));
  const code = (await Promise.all(files.map((name) => readFile(new URL(`../src/${name.replaceAll("\\", "/")}`, import.meta.url), "utf8")))).join("\n");
  for (const item of HELP) {
    for (const target of [item.target, ...(item.fallback ?? []).map((other) => other.target)]) assert.match(code, new RegExp(`data-tour=[^>\n]*"${target}"`), `${item.id}: ${target}`);
    if (item.click) assert.ok(code.includes(`\`${item.click.replace(/-[a-z]+$/, "")}-\${key`), item.click);
  }
});

test("ayuda: respuestas cortas, completas en los cuatro idiomas y con botones que existen", () => {
  const base = flat(PAGE_HELP_TEXTS.en);
  assert.deepEqual(Object.keys(PAGE_HELP_TEXTS.en.items).sort(), HELP.map((item) => item.id).sort());
  for (const [language, texts] of Object.entries(PAGE_HELP_TEXTS)) {
    const own = flat(texts);
    assert.deepEqual(own.map(([k]) => k), base.map(([k]) => k), language);
    own.forEach(([key, value], i) => {
      if (language !== "en") assert.notEqual(value, base[i][1], `${language}${key}`);
      for (const [, name] of value.matchAll(/\{([^}]+)\}/g)) assert.ok(translations.es.copy[name] && translations["zh-Hans"].copy[name] && translations["zh-Hant-TW"].copy[name], `${key}: ${name}`);
      assert.equal(value.split("**").length % 2, 1, `${language}${key}: negrita sin cerrar`);
      if (/^e[ns]$/.test(language)) assert.ok(value.split(/\s+/).length <= 36, `${language}${key} es largo`);
    });
  }
  const all = (language) => flat(PAGE_HELP_TEXTS[language]).map(([, v]) => v).join("");
  assert.doesNotMatch(all("zh-Hans"), HANT_ONLY);
  assert.doesNotMatch(all("zh-Hant-TW"), HANS_ONLY);
  assert.doesNotMatch(all("zh-Hant-TW"), /留白/);
});

test("ayuda: la respuesta cambia según lo que haya en la pantalla", () => {
  const texts = PAGE_HELP_TEXTS.es;
  const t = (key) => translations.es.copy[key] ?? key;
  assert.match(answerFor({ texts, id: "credit-pago", t, found: { first: "pick" } }), /^\*\*Primero elige de quién es la cuenta\.\*\*\n\nElige si te paga/);
  assert.match(answerFor({ texts, id: "credit-fiado", t, found: { first: "add" } }), /^Primero agrega un cliente con \*\*Nuevo cliente\*\*/);
  assert.match(answerFor({ texts, id: "clients-reminder", t, found: {} }), /en su cuenta, \*\*Recordar por WhatsApp\*\*/);
  assert.match(answerFor({ texts, id: "nav-menu", t, native: true }), /^Toca \*\*Más\*\*/);
});

test("práctica: el fiado suma, el pago resta y nunca supera la deuda", () => {
  assert.equal(play({ type: "fiado" }), START, "sin elegir nada no se anota");
  const owed = play({ type: "toggle", id: "bread" }, { type: "toggle", id: "milk" }, { type: "fiado" });
  assert.equal(debtOf(owed), 350);
  assert.equal(debtOf(practiceReducer(owed, { type: "pago", full: false })), 250);
  const settled = practiceReducer(owed, { type: "pago", full: true });
  assert.equal(debtOf(settled), 0);
  assert.ok(!debtorsOf(settled).some((d) => d.id === "customer"), "quien pagó todo ya no sale entre los que deben");
  for (const item of ITEMS) assert.ok(PARTIAL_CENTS < totalOf([item.id]), item.id);
});

test("práctica: solo se termina tocando a quien está vencido, que sale primero", () => {
  const list = play({ type: "toggle", id: "rice" }, { type: "fiado" }, { type: "pago", full: false });
  assert.equal(debtorsOf(list)[0].late, true);
  const missed = practiceReducer(list, { type: "cobrar", id: "tomorrow" });
  assert.deepEqual([missed.step, missed.missed], ["cobrar", "tomorrow"]);
  assert.equal(practiceReducer(missed, { type: "cobrar", id: "late" }).step, "listo");
});

test("la práctica no puede alcanzar los datos: ni api, ni cola, ni consultas, ni almacenamiento", async () => {
  const allowed = new Set(["react", "react-dom", "lucide-react"]);
  const pending = ["@/tour/Practice.jsx"];
  const visited = new Set();
  while (pending.length > 0) {
    const path = pending.pop();
    if (visited.has(path)) continue;
    visited.add(path);
    if (path.includes("/contexts/")) continue; // idioma: lo comparte toda la app
    const source = await readFile(new URL(path.replace("@/", "../src/"), import.meta.url), "utf8");
    if (path.includes("/tour/")) assert.doesNotMatch(source, /localStorage|fetch\(|indexedDB/, path);
    for (const [, name] of source.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)) {
      if (allowed.has(name)) continue;
      assert.match(name, /^@\//, `${path} importa ${name}`);
      assert.doesNotMatch(name, /^@\/(api|offline|native)(\/|$)/, `${path} importa ${name}`);
      let file = "";
      for (const end of ["", ".js", ".jsx", "/index.js"]) {
        if (/\.jsx?$/.test(name + end) && (await readFile(new URL((name + end).replace("@/", "../src/"), import.meta.url)).catch(() => null))) file ||= name + end;
      }
      assert.ok(file, `${path}: no se encuentra ${name}`);
      pending.push(file);
    }
  }
  assert.ok(visited.has("@/tour/practiceLogic.js") && visited.has("@/lib/credit.js"));
});

test("consejos: solo tras activarlos, una vez cada uno y por persona", () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  assert.equal(hasTip("a", "fix", storage), false, "quien ya conocía la app no recibe consejos");
  enableTips("a", storage);
  assert.ok(TIPS.every((id) => hasTip("a", id, storage)));
  removeTip("a", "fix", storage);
  assert.equal(hasTip("a", "fix", storage), false);
  assert.equal(hasTip("a", "clients", storage), true);
  assert.equal(hasTip("b", "clients", storage), false);
  data.set("fiao:tips:v1:a", "{roto");
  assert.equal(hasTip("a", "clients", storage), false);
});

test("práctica y consejos: los cuatro idiomas tienen los mismos textos y no mezclan escrituras", () => {
  const base = flat(PRACTICE_TEXTS.en);
  for (const [language, texts] of Object.entries(PRACTICE_TEXTS)) {
    const own = flat(texts);
    assert.deepEqual(own.map(([k]) => k), base.map(([k]) => k), language);
    if (language !== "en") own.forEach(([key, value], i) => key === ".comma" || assert.notEqual(value, base[i][1], `${language}${key}`));
  }
  const all = (language) => flat(PRACTICE_TEXTS[language]).map(([, v]) => v).join("");
  assert.doesNotMatch(all("zh-Hans"), HANT_ONLY);
  assert.doesNotMatch(all("zh-Hant-TW"), HANS_ONLY);
});
