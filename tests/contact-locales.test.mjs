import test from "node:test";
import assert from "node:assert/strict";
import { CONTACT_FAQ_ZH_HANS, CONTACT_FAQ_ZH_HANT_TW } from "../src/lib/contactTranslations.zh.js";

test("las cinco FAQ de contacto están completas en ambos locales chinos", () => {
  for (const faq of [CONTACT_FAQ_ZH_HANS, CONTACT_FAQ_ZH_HANT_TW]) {
    assert.equal(faq.length, 5);
    assert.ok(faq.every((item) => item.q.length > 0 && item.a.length > 0));
    const all = faq.map((item) => item.q + item.a).join("\n");
    assert.match(all, /WhatsApp/);
    assert.match(all, /Excel/);
    assert.match(all, /Android/);
  }
});

test("la FAQ nombra el bloqueo de crédito con el mismo término que la interfaz", () => {
  assert.match(CONTACT_FAQ_ZH_HANS.map((item) => item.a).join("\\n"), /超额赊账拦截/);
  assert.match(CONTACT_FAQ_ZH_HANT_TW.map((item) => item.a).join("\\n"), /超額賒帳攔截/);
});

test("la FAQ tradicional usa una expresión natural para indicar que no hace falta formación", () => {
  const answer = CONTACT_FAQ_ZH_HANT_TW[1].a;
  assert.match(answer, /不需要特別訓練/);
  assert.doesNotMatch(answer, /無需培訓/);
});
