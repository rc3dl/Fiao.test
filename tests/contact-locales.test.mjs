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
