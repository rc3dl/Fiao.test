import test from "node:test";
import assert from "node:assert/strict";
import { getLandingCopy } from "../src/components/home/landingTranslations.zh.js";

test("la portada tiene cobertura estructural completa para los dos idiomas chinos", () => {
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    const copy = getLandingCopy(language);
    assert.ok(copy);
    assert.equal(copy.steps.length, 4);
    assert.equal(copy.androidPoints.length, 3);
    assert.equal(copy.installSteps.length, 3);
    assert.equal(copy.faqs.length, 5);
    assert.ok(copy.heroPrefix && copy.heroHighlight && copy.heroSuffix);
    assert.ok(copy.finalHeadline && copy.finalAction);
    assert.ok(copy.phoneLabel("B/. 10.00").includes("B/. 10.00"));
  }
});

test("cada locale usa su escritura y vocabulario propio", () => {
  const hans = getLandingCopy("zh-Hans");
  const hant = getLandingCopy("zh-Hant-TW");
  assert.match(hans.heroPrefix, /让你的/);
  assert.match(hant.heroPrefix, /讓你的/);
  assert.match(hans.faqs[0].q, /哪些内容/);
  assert.match(hant.faqs[0].q, /哪些項目/);
});

test("la portada describe como diarios los recordatorios Android en ambos chinos", () => {
  assert.equal(getLandingCopy("zh-Hans").androidPoints[2].title, "每日提醒");
  assert.equal(getLandingCopy("zh-Hant-TW").androidPoints[2].title, "每日提醒");
});

test("la FAQ de la portada usa el nombre exacto del bloqueo de crédito", () => {
  assert.match(getLandingCopy("zh-Hans").faqs[4].a, /超额赊账拦截/);
  assert.match(getLandingCopy("zh-Hant-TW").faqs[4].a, /超額賒帳攔截/);
});
