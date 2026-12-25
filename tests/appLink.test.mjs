// Enlaces internos de la app Android, el permiso para volver de un inicio de sesión y el conteo del recordatorio.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseAppLink } from "../src/lib/appLink.js";
import { isOAuthExpected } from "../src/lib/oauthReturn.js";

test("los enlaces internos solo llevan a las cinco pantallas permitidas", () => {
  assert.equal(parseAppLink("com.fiao.panama://app/panel"), "/dashboard");
  assert.equal(parseAppLink("com.fiao.panama://app/fiado"), "/credit?new=fiado");
  assert.equal(parseAppLink("com.fiao.panama://app/pago"), "/credit?new=pago");
});

test("un enlace que intenta llevar algo más se ignora", () => {
  const bad = [
    null, undefined, "", "com.fiao.panama://app", "com.fiao.panama://app/", "com.fiao.panama://app/admin",
    "com.fiao.panama://app/pago?amount=500", "com.fiao.panama://app/pago/123", "com.fiao.panama://app/pago#x",
    "com.fiao.panama://app.evil/pago", "https://app/pago", "x com.fiao.panama://app/pago", "com.fiao.panama://app/pago\n",
    "com.fiao.panama://app/constructor", "com.fiao.panama://auth#access_token=a",
  ];
  for (const link of bad) assert.equal(parseAppLink(link), null, String(link));
});

test("el widget y los accesos del icono usan enlaces que la app conoce", () => {
  const xml = readFileSync("android/app/src/main/res/xml/atajos.xml", "utf8");
  const links = [...xml.matchAll(/com\.fiao\.panama:\/\/app\/[^"]*/g)].map((m) => m[0]);
  assert.ok(links.length >= 3);
  for (const link of links) assert.ok(parseAppLink(link), link);
  const widget = readFileSync("android/app/src/main/java/com/fiao/panama/widget/ResumenWidget.kt", "utf8");
  const targets = [...widget.matchAll(/abrir\(context, "([a-z]+)"\)/g)].map((m) => m[1]);
  assert.ok(targets.length >= 1);
  for (const target of targets) assert.ok(parseAppLink(`com.fiao.panama://app/${target}`), target);
});

test("solo se acepta volver de un inicio de sesión pedido hace menos de 15 minutos", () => {
  const now = 1_800_000_000_000;
  const minutes = (n) => String(now - n * 60_000);
  assert.equal(isOAuthExpected(minutes(1), now), true);
  assert.equal(isOAuthExpected(minutes(14.9), now), true);
  assert.equal(isOAuthExpected(minutes(15), now), false);
  assert.equal(isOAuthExpected(minutes(-1), now), false, "una hora futura no vale");
  for (const missing of [null, undefined, "", "abc", "0"]) assert.equal(isOAuthExpected(missing, now), false);
});
