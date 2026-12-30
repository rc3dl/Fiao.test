// El recorrido rápido enseña lo esencial en orden; el detalle de cada pantalla queda en su propio recorrido.
import test from "node:test";
import assert from "node:assert/strict";
import { buildTour } from "../src/tour/tour.js";
import { TOUR_STEPS } from "../src/tour/tourSteps.js";
import { localizeTourStep, getTourUi } from "../src/tour/tourTranslations.js";

const ids = (options) => buildTour(TOUR_STEPS, options).map((s) => s.id);

test("recorrido rápido: corto, y abre la cuenta antes de enseñar los formularios", () => {
  const quick = ids({ scope: "all" });
  assert.ok(quick.length <= 12, `${quick.length} pasos`);
  assert.equal(quick[0], "welcome");
  assert.equal(quick.at(-1), "done");
  assert.ok(quick.indexOf("credit-card") < quick.indexOf("credit-new"));
  assert.deepEqual(ids({ scope: "page", pathname: "/privacy" }), quick);
});

test("ningún paso se queda fuera de los dos recorridos", () => {
  const seen = new Set(ids({ scope: "all" }));
  for (const { path } of TOUR_STEPS) for (const id of ids({ scope: "page", pathname: path })) seen.add(id);
  assert.deepEqual(TOUR_STEPS.filter((s) => !seen.has(s.id)).map((s) => s.id), []);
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
    for (const key of ["guidedTour", "pageTour", "pageTourDescription", "fullTour", "fullTourDescription", "startTour", "maybeLater", "skipTour", "back", "next", "finish", "closeTour", "loading"]) {
      assert.notEqual(ui[key], baseUi[key], `${language}: tour UI ${key}`);
    }
    assert.equal(ui.stepOf(2, 8), "第 2 步，共 8 步");
  }
});

test("el tutorial chino no mezcla caracteres exclusivos del otro sistema de escritura", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../src/tour/tourTranslations.js", import.meta.url), "utf8");
  const lines = source.split("\\n");
  const hansStart = lines.findIndex((line) => line.startsWith("const STEPS_ZH_HANS"));
  const hantStart = lines.findIndex((line) => line.startsWith("const STEPS_ZH_HANT_TW"));
  const spanishStart = lines.findIndex((line, index) => index > hantStart && line.startsWith("const CHAPTERS_ES"));
  assert.ok(hansStart >= 0 && hantStart > hansStart && spanishStart > hantStart, "se encuentran ambos catálogos chinos");
  const hans = lines.slice(hansStart, hantStart).join("\\n");
  const hant = lines.slice(hantStart, spanishStart).join("\\n");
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
  assert.equal(step.title, "如果紀錄有誤");
});
