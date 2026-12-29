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
