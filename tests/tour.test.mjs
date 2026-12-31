// La práctica enseña lo esencial haciéndolo; el detalle de cada pantalla queda en su propio recorrido.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { buildTour, enableTips, hasTip, removeTip, TIPS } from "../src/tour/tour.js";
import { debtOf, debtorsOf, ITEMS, PARTIAL_CENTS, practiceReducer, START, totalOf } from "../src/tour/practiceLogic.js";
import { PRACTICE_TEXTS } from "../src/tour/practiceTexts.js";
import { TOUR_STEPS } from "../src/tour/tourSteps.js";
import { localizeTourStep, getTourUi } from "../src/tour/tourTranslations.js";

const ids = (options) => buildTour(TOUR_STEPS, options).map((s) => s.id);
const play = (...actions) => actions.reduce(practiceReducer, START);

test("cada página enseña solo lo suyo, y sin pasos propios no hay recorrido", () => {
  const seen = new Set(TOUR_STEPS.flatMap(({ path }) => ids({ pathname: path })));
  assert.deepEqual(TOUR_STEPS.filter((s) => !seen.has(s.id)).map((s) => s.id), []);
  assert.ok(ids({ pathname: "/dashboard" }).includes("nav-links"));
  assert.deepEqual(ids({ pathname: "/privacy" }), []);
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
  const flat = (value, path = "") => (typeof value === "object" ? Object.entries(value).flatMap(([k, v]) => flat(v, `${path}.${k}`)) : [[path, typeof value === "function" ? value(1, 3) : value]]);
  const base = flat(PRACTICE_TEXTS.en);
  for (const [language, texts] of Object.entries(PRACTICE_TEXTS)) {
    const own = flat(texts);
    assert.deepEqual(own.map(([k]) => k), base.map(([k]) => k), language);
    if (language !== "en") own.forEach(([key, value], i) => key === ".comma" || assert.notEqual(value, base[i][1], `${language}${key}`));
  }
  const all = (language) => flat(PRACTICE_TEXTS[language]).map(([, v]) => v).join("");
  assert.doesNotMatch(all("zh-Hans"), /[後會應對還這該過進書見開關長變現話個們裡體頭實點條時務帳財貨筆錄認讓為與從來無電門問買賣邊聽經數線試設記論動號圖頁給請沒學簡轉單麵練習儲範鄰謝額標庫減選幾內歸類]/);
  assert.doesNotMatch(all("zh-Hant-TW"), /[后会应对还这该过进书见开关长变现话个们里体头实点条时务账财货笔录认让为与从来无电门问买卖边听经数线试设记论动号图页给请没学简转单练习储范邻谢额标库减选几内归类]/);
});

test("cada paso tiene español", () => {
  for (const step of TOUR_STEPS) assert.notEqual(localizeTourStep(step, "es").body, step.body, step.id);
});

test("los dos idiomas chinos localizan todos los pasos y sus variantes", () => {
  const optionalFields = ["mobileBody", "nativeBody", "tip", "nativeTip", "missingBody"];
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    for (const step of TOUR_STEPS) {
      const localized = localizeTourStep(step, language);
      assert.notEqual(localized.title, step.title, `${language}: ${step.id} title`);
      assert.notEqual(localized.chapter, step.chapter, `${language}: ${step.id} chapter`);
      assert.notEqual(localized.body, step.body, `${language}: ${step.id} body`);
      for (const field of optionalFields) {
        if (step[field]) assert.notEqual(localized[field], step[field], `${language}: ${step.id} ${field}`);
      }
      if (step.fallback) {
        assert.ok(localized.fallback, `${language}: ${step.id} fallback`);
        for (const field of ["title", "body"]) {
          if (step.fallback[field]) assert.notEqual(localized.fallback[field], step.fallback[field], `${language}: ${step.id} fallback.${field}`);
        }
      }
    }

    const baseUi = getTourUi("en");
    const ui = getTourUi(language);
    for (const key of ["guidedTour", "pageTour", "pageTourDescription", "fullTour", "fullTourDescription", "practice", "skipTour", "back", "next", "finish", "closeTour", "loading"]) {
      assert.notEqual(ui[key], baseUi[key], `${language}: tour UI ${key}`);
    }
    assert.equal(ui.stepOf(2, 8), "第 2 步，共 8 步");
  }
});

test("el tutorial chino no mezcla caracteres exclusivos del otro sistema de escritura", async () => {
  const source = await readFile(new URL("../src/tour/tourTranslations.js", import.meta.url), "utf8");
  const lines = source.split("\n");
  const hansStart = lines.findIndex((line) => line.startsWith("const STEPS_ZH_HANS"));
  const hantStart = lines.findIndex((line) => line.startsWith("const STEPS_ZH_HANT_TW"));
  const spanishStart = lines.findIndex((line, index) => index > hantStart && line.startsWith("const CHAPTERS_ES"));
  assert.ok(hansStart >= 0 && hantStart > hansStart && spanishStart > hantStart, "se encuentran ambos catálogos chinos");
  const hans = lines.slice(hansStart, hantStart).join("\n");
  const hant = lines.slice(hantStart, spanishStart).join("\n");
  const traditionalOnly = "後發業會應對還這該過進書見開關長變現話個們裡體頭實點條時務帳財貨筆錄認讓為與從來無網電門問寫車東買賣邊遠處聲聽觀萬專眾國經數線標備試雲傳設記論動區號圖頁給請現務邊沒學盡廣際簡轉張兒準養復園穩歡響隨團";
  const simplifiedOnly = "后发业会应对还这该过进书见开关长变现话个们里体头实点条时务账财货笔录认让为与从来无网电门问写车东买卖边远处声听观万专众国经数线标备试云传设记论动区号图页给请现务边没学尽广际简转张儿准养复园稳欢响随团";
  assert.equal([...traditionalOnly].find((character) => hans.includes(character)), undefined);
  assert.equal([...simplifiedOnly].find((character) => hant.includes(character)), undefined);
});

test("el tutorial tradicional usa 留空 para los campos que se dejan vacíos", () => {
  for (const id of ["clients-new", "credit-new"]) {
    const step = localizeTourStep(TOUR_STEPS.find((item) => item.id === id), "zh-Hant-TW");
    assert.match(step.body, /留空/);
    assert.doesNotMatch(step.body, /留白/);
  }
});

test("el tutorial tradicional usa 紀錄 como sustantivo para el historial", () => {
  const step = localizeTourStep(TOUR_STEPS.find((item) => item.id === "credit-fix"), "zh-Hant-TW");
  assert.equal(step.title, "如果記錯了");
});
