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
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    for (const step of TOUR_STEPS) {
      const localized = localizeTourStep(step, language);
      assert.notEqual(localized.title, step.title, `${language}: ${step.id} title`);
      assert.notEqual(localized.chapter, step.chapter, `${language}: ${step.id} chapter`);
      assert.ok(localized.body, `${language}: ${step.id} body`);
    }
    const ui = getTourUi(language);
    assert.ok(ui.startTour);
    assert.ok(ui.stepOf(2, 8).includes("2"));
  }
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
