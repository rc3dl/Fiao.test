// Botones de acceso: solo los proveedores que Supabase declara activos.
import test, { after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./support/app.mjs";

const app = await startApp();
after(() => app.stop());
const { fetchActiveProviders, lastKnownProviders } = await app.load("api/authProviders");
const realFetch = globalThis.fetch;
const answer = (body, status = 200) => { globalThis.fetch = async () => new Response(typeof body === "string" ? body : JSON.stringify(body), { status }); };
beforeEach(() => {
  globalThis.fetch = realFetch;
  localStorage.clear();
  app.fail();
});

test("solo cuentan los activos, y se recuerda la última respuesta", async () => {
  assert.equal(lastKnownProviders(), null);
  assert.deepEqual(await fetchActiveProviders(), ["email", "google", "facebook"]);
  assert.deepEqual(lastKnownProviders(), ["email", "google", "facebook"]);
});

test("ninguno activo no es un fallo; solo vale true, no el texto", async () => {
  answer({ external: { google: false, apple: "true" } });
  assert.deepEqual(await fetchActiveProviders(), []);
});

test("sin red, con error o con una respuesta rara falla y conserva lo que se sabía", async () => {
  await fetchActiveProviders();
  for (const [body, status] of [[{}, 200], ["<html>", 200], [{ msg: "x" }, 500]]) {
    answer(body, status);
    await assert.rejects(fetchActiveProviders());
  }
  globalThis.fetch = realFetch;
  app.fail({ match: "/auth/v1/settings", action: "drop", times: 1 });
  await assert.rejects(fetchActiveProviders());
  assert.deepEqual(lastKnownProviders(), ["email", "google", "facebook"]);
});
