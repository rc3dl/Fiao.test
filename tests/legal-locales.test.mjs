import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("los textos auxiliares legales usan la escritura correcta para cada locale", async () => {
  const terms = await readFile(new URL("../src/pages/Terms.jsx", import.meta.url), "utf8");
  const privacy = await readFile(new URL("../src/pages/Privacy.jsx", import.meta.url), "utf8");
  assert.ok(terms.includes("本条款说明通过网站和 Android 应用使用 FIA'O"));
  assert.ok(terms.includes("本條款說明透過網站和 Android 應用程式使用 FIA'O"));
  assert.ok(terms.includes("FIA'O 仍在开发中"));
  assert.ok(terms.includes("FIA'O 仍在開發中"));
  assert.ok(privacy.includes("本页说明 FIA'O 可能使用哪些信息"));
  assert.ok(privacy.includes("本頁說明 FIA'O 可能使用哪些資訊"));
  assert.ok(privacy.includes("在正式对外提供服务前"));
  assert.ok(privacy.includes("在正式對外提供服務前"));
});

test("Términos conserva diez secciones por variante china", async () => {
  const terms = await readFile(new URL("../src/pages/Terms.jsx", import.meta.url), "utf8");
  assert.equal((terms.match(/"heading":/g) || []).length, 20);
});

test("los términos en chino tradicional no mezclan la forma simplificada de 准", async () => {
  const terms = await readFile(new URL("../src/pages/Terms.jsx", import.meta.url), "utf8");
  assert.ok(terms.includes("你獲準管理"));
  assert.ok(!terms.includes("你獲准管理"));
});

test("el aviso tradicional de privacidad no repite el sustantivo 資料", async () => {
  const privacy = await readFile(new URL("../src/pages/Privacy.jsx", import.meta.url), "utf8");
  assert.ok(privacy.includes("並補齊資料控制者的法定身分資訊。"));
  assert.ok(!privacy.includes("並補上資料控制者的法定身分資料。"));
});

test("los textos legales y recursos Android no mezclan caracteres exclusivos entre escrituras chinas", async () => {
  const [terms, privacy, privacyCatalog, hansXml, hantXml, tour] = await Promise.all([
    readFile(new URL("../src/pages/Terms.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/pages/Privacy.jsx", import.meta.url), "utf8"),
    readFile(new URL("../src/lib/privacyTranslations.zh.js", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/res/values-b+zh+Hans/strings.xml", import.meta.url), "utf8"),
    readFile(new URL("../android/app/src/main/res/values-b+zh+Hant+TW/strings.xml", import.meta.url), "utf8"),
    readFile(new URL("../src/tour/tourTranslations.js", import.meta.url), "utf8"),
  ]);
  const traditionalOnly = "後發業會應對還這該過進書見開關長變現話個們裡體頭實點條時務帳財貨筆錄認讓為與從來無網電門問寫車東買賣邊遠處聲聽觀萬專眾國經數線標備試雲傳設記論動區號圖頁給請現務邊沒學盡廣際簡轉張兒準養復園穩歡響隨團";
  const simplifiedOnly = "后发业会应对还这该过进书见开关长变现话个们里体头实点条时务账财货笔录认让为与从来无网电门问写车东买卖边远处声听观万专众国经数线标备试云传设记论动区号图页给请现务边没学尽广际简转张儿准养复园稳欢响随团";
  const hasAny = (source, chars) => [...chars].some((char) => source.includes(char));

  const hansTermsStart = terms.indexOf("const sections = zhHans ? [");
  const hantTermsStart = terms.indexOf(" : zhHant ? [", hansTermsStart);
  const termsEnd = terms.indexOf(" : sectionsDefault;", hantTermsStart);
  assert.ok(hansTermsStart >= 0 && hantTermsStart > hansTermsStart && termsEnd > hantTermsStart);
  const hansTerms = terms.slice(hansTermsStart, hantTermsStart);
  const hantTerms = terms.slice(hantTermsStart, termsEnd);

  const hantPrivacyStart = privacyCatalog.indexOf("export const PRIVACY_ZH_HANT_TW");
  assert.ok(hantPrivacyStart >= 0);
  const hantPrivacy = privacyCatalog.slice(hantPrivacyStart);
  const hantTour = [
    tour.slice(tour.indexOf("const TOUR_UI_ZH_HANT_TW"), tour.indexOf("const CHAPTERS_ZH_HANS")),
    tour.slice(tour.indexOf("const CHAPTERS_ZH_HANT_TW"), tour.indexOf("const STEPS_ZH_HANS")),
    tour.slice(tour.indexOf("const STEPS_ZH_HANT_TW"), tour.indexOf("const CHAPTERS_ES")),
  ].join("\\n");

  assert.equal(hasAny(hansTerms, traditionalOnly), false, "Términos simplificados");
  assert.equal(hasAny(hantTerms, simplifiedOnly), false, "Términos tradicionales");
  assert.equal(hasAny(hantPrivacy, simplifiedOnly), false, "Privacidad tradicional");
  assert.equal(hasAny(hantXml, simplifiedOnly), false, "Android tradicional");
  assert.equal(hasAny(hansXml, traditionalOnly), false, "Android simplificado");
  assert.equal(hasAny(hantTour, simplifiedOnly), false, "Tutorial tradicional");

  const privacyIntroHant = privacy.split("zhHant ? \"")[1]?.split("\" : \"This page")[0] || "";
  assert.equal(hasAny(privacyIntroHant, simplifiedOnly), false, "Aviso de privacidad tradicional");
});

test("los términos chinos evitan repeticiones y expresiones calcadas", async () => {
  const terms = await readFile(new URL("../src/pages/Terms.jsx", import.meta.url), "utf8");
  assert.ok(terms.includes("访问或使用本服务，即表示你同意遵守本条款和适用法律。"));
  assert.ok(terms.includes("存取或使用本服務，即表示你同意遵守本條款及適用法律。"));
  assert.ok(terms.includes("FIA'O 可用來記錄客戶資料、賒帳與收款"));
  assert.ok(terms.includes("你無權管理的資訊"));
  assert.ok(terms.includes("你无权管理的信息"));
});
