import test from "node:test";
import assert from "node:assert/strict";
import { PRIVACY_ZH_HANS, PRIVACY_ZH_HANT_TW } from "../src/lib/privacyTranslations.zh.js";

test("las dos políticas conservan las nueve secciones, párrafos, viñetas y enlaces", () => {
  for (const sections of [PRIVACY_ZH_HANS, PRIVACY_ZH_HANT_TW]) {
    assert.equal(sections.length, 9);
    assert.deepEqual(sections.map((section) => section.paragraphs?.length || 0), [2, 1, 0, 2, 2, 2, 2, 2, 1]);
    assert.deepEqual(sections.map((section) => section.bullets?.length || 0), [0, 6, 6, 0, 0, 0, 0, 0, 0]);
    assert.equal(sections[7].links.length, 2);
    assert.equal(sections[7].links[0].href, "https://infojuridica.procuraduria-admon.gob.pa/norma_screen?numsec=52898");
    assert.equal(sections[7].links[1].href, "https://www.gacetaoficial.gob.pa/storage/gacetas/2021/05/29296_A/85281.pdf");
  }
});

test("la política conserva referencias normativas, proveedores y garantías descritas", () => {
  for (const sections of [PRIVACY_ZH_HANS, PRIVACY_ZH_HANT_TW]) {
    const all = sections.flatMap((section) => [section.heading, ...(section.paragraphs || []), ...(section.bullets || [])]).join("\n");
    assert.match(all, /2019/);
    assert.match(all, /Supabase/);
    assert.match(all, /WhatsApp/);
    assert.match(all, /RLS/);
  }
});

test("la terminología de privacidad sobre perfiles publicitarios y control de datos es correcta", () => {
  const hans = PRIVACY_ZH_HANS.flatMap((section) => [section.heading, ...(section.paragraphs || []), ...(section.bullets || [])]).join("\\n");
  const hant = PRIVACY_ZH_HANT_TW.flatMap((section) => [section.heading, ...(section.paragraphs || []), ...(section.bullets || [])]).join("\\n");
  assert.match(hans, /广告画像/);
  assert.match(hant, /廣告輪廓/);
  assert.doesNotMatch(hant, /廣告檔案/);
  assert.match(hant, /資料列安全原則/);
  assert.match(hant, /資料擁有者/);
});

test("la política formula con claridad las condiciones para compartir información", () => {
  const hans = PRIVACY_ZH_HANS[5].paragraphs.join("\\n");
  const hant = PRIVACY_ZH_HANT_TW[5].paragraphs.join("\\n");
  assert.match(hans, /只有在提供你所使用的功能确有必要/);
  assert.match(hant, /FIA'O 僅會在提供你所使用的功能確有必要/);
  assert.doesNotMatch(hant, /只有在營運你所使用的功能/);
});

test("la política tradicional distingue datos personales y usa terminología taiwanesa natural", () => {
  const first = PRIVACY_ZH_HANT_TW[0].paragraphs[0];
  const sharing = PRIVACY_ZH_HANT_TW[5].paragraphs[0];
  const security = PRIVACY_ZH_HANT_TW[6].paragraphs[0];
  assert.match(first, /建立帳戶並經營店鋪的使用者/);
  assert.match(first, /客戶資料/);
  assert.match(sharing, /使用者的個人資料/);
  assert.match(security, /資料列安全原則/);
  assert.doesNotMatch(sharing, /個人資訊/);
});
