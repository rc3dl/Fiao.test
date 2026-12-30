import test from "node:test";
import assert from "node:assert/strict";
import { getLandingCopy, getProvinceLabel, getDemoStoreName } from "../src/components/home/landingTranslations.zh.js";
import { PROVINCES } from "../src/components/home/panama.js";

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

test("las provincias y comarcas de la portada se traducen sin cambiar sus valores internos", () => {
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    const labels = PROVINCES.map(({ name }) => getProvinceLabel(language, name));
    assert.equal(labels.length, 13);
    assert.ok(labels.every((label) => /\p{Script=Han}/u.test(label)));
    assert.ok(labels.every((label, index) => label !== PROVINCES[index].name));
  }
  assert.equal(getProvinceLabel("zh-Hans", "Chiriquí"), "奇里基省");
  assert.equal(getProvinceLabel("zh-Hant-TW", "Chiriquí"), "奇里基省");
  assert.equal(getProvinceLabel("es", "Chiriquí"), "Chiriquí");
  assert.equal(getProvinceLabel("en", "Chiriquí"), "Chiriquí");
});


test("el comercio ficticio de ejemplo se muestra en el idioma elegido", () => {
  assert.equal(getDemoStoreName("es"), "Tienda La Esquina");
  assert.equal(getDemoStoreName("en"), "The Corner Store");
  assert.equal(getDemoStoreName("zh-Hans"), "街角小店");
  assert.equal(getDemoStoreName("zh-Hant-TW"), "街角小店");
});
