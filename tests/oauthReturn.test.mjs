import test from "node:test";
import assert from "node:assert/strict";
import { parseNativeAuthReturn } from "../src/lib/oauthReturn.js";

const R = "com.fiao.panama://auth";

test("el código de un solo uso se lee de la consulta, también con el fragmento que añade Facebook", () => {
  for (const url of [`${R}?code=CODE123`, `${R}/?code=CODE123`, `${R}?code=CODE123#_=_`]) {
    assert.deepEqual(parseNativeAuthReturn(url, R), { kind: "code", code: "CODE123" }, url);
  }
});

test("una sesión ya hecha no se acepta por el enlace, y su contenido no sale en el resultado", () => {
  for (const url of [`${R}#access_token=SECRETO&refresh_token=B`, `${R}?access_token=SECRETO&refresh_token=B`, `${R}#code=SECRETO`]) {
    assert.deepEqual(parseNativeAuthReturn(url, R), { kind: "error" }, url);
  }
});

test("enlaces con otro host, ruta, esquema o credenciales se ignoran", () => {
  for (const bad of [
    "com.fiao.panama://authx#access_token=A&refresh_token=B",
    "com.fiao.panama://auth.evil.com#access_token=A&refresh_token=B",
    "com.fiao.panama://auth/extra#access_token=A&refresh_token=B",
    "com.fiao.panama://evil@auth#access_token=A&refresh_token=B",
    "com.fiao.panama://auth:99#access_token=A&refresh_token=B",
    "https://auth/#access_token=A&refresh_token=B",
    "otra.app://auth#access_token=A&refresh_token=B",
    "no es una url",
    "",
    undefined,
  ]) assert.equal(parseNativeAuthReturn(bad, R).kind, "ignore", String(bad));
});

test("si el proveedor informa un fallo, no hay código que canjear", () => {
  for (const url of [`${R}?error=access_denied&error_description=x`, `${R}?error=x&code=C`, `${R}#error=access_denied`, R]) {
    assert.deepEqual(parseNativeAuthReturn(url, R), { kind: "error" }, url);
  }
});
