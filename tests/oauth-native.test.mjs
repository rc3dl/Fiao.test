// Entrar con Facebook en Android: el enlace de vuelta trae un código que solo vale con la clave de este teléfono.
import test, { after, before, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./support/app.mjs";

let app, userId, oauth, supabase, authClient;
const opened = [];
const keys = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
const verifiers = () => keys().filter((name) => name.endsWith("-code-verifier"));
const session = async () => (await supabase.auth.getSession()).data.session;

before(async () => {
  app = await startApp({ native: true });
  userId = await app.addUser("facebook@fiao.test");
  oauth = await app.load("native/oauthPkce");
  ({ supabase } = await app.load("api/supabaseClient"));
  ({ authClient } = await app.load("api/authClient"));
  globalThis.open = (url) => { opened.push(url); return {}; }; // el navegador del teléfono
});
beforeEach(async () => {
  app.fail();
  await supabase.auth.signOut({ scope: "local" });
  oauth.forgetOAuth();
});
after(() => app.stop());

const start = async () => (await oauth.startOAuth("facebook")).url;

test("«Continuar con Facebook» abre el proveedor con el reto PKCE y la vuelta de la app", async () => {
  await authClient.loginWithProvider("facebook");
  const url = new URL(opened.at(-1));
  assert.equal(url.searchParams.get("provider"), "facebook");
  assert.equal(url.searchParams.get("code_challenge_method"), "s256");
  assert.match(url.searchParams.get("code_challenge"), /^[\w-]{43}$/);
  assert.equal(url.searchParams.get("redirect_to"), "com.fiao.panama://auth");
  for (const name of verifiers()) assert.ok(!opened.at(-1).includes(JSON.parse(localStorage.getItem(name))), "la clave no viaja");
});

test("el código da la sesión a la app, y no queda ninguna clave ni segunda copia de la sesión", async () => {
  const code = app.server.approveOAuth(await start(), userId);
  assert.ok(verifiers().length > 0, "la clave sobrevive si Android cierra la app con el navegador delante");
  assert.equal(await oauth.finishOAuth(code), null);
  assert.equal((await session()).user.id, userId);
  assert.deepEqual(verifiers(), []);
  assert.deepEqual(keys().filter((name) => name.startsWith("fiao-oauth")), []);
  assert.equal((await supabase.auth.getUser()).data.user.id, userId, "la sesión entregada sigue viva");
});

test("un código robado no sirve sin la clave, ni con la de otro intento", async () => {
  const stolen = app.server.approveOAuth(await start(), userId);
  oauth.forgetOAuth(); // otro teléfono, u otra app
  assert.ok(await oauth.finishOAuth(stolen));
  assert.equal(await session(), null);

  const old = app.server.approveOAuth(await start(), userId);
  await start();
  assert.ok(await oauth.finishOAuth(old));
  assert.equal(await session(), null);
  assert.deepEqual(verifiers(), []);
});

test("un código vale una sola vez", async () => {
  const code = app.server.approveOAuth(await start(), userId);
  assert.equal(await oauth.finishOAuth(code), null);
  assert.ok(await oauth.finishOAuth(code));
});

test("si la red falla al canjear, se avisa y no queda nada a medias", async () => {
  const code = app.server.approveOAuth(await start(), userId);
  app.fail({ match: "POST /auth/v1/token", action: "drop", times: 9 });
  const { isNetworkError } = await app.load("lib/apiError");
  assert.ok(isNetworkError(await oauth.finishOAuth(code)));
  assert.equal(await session(), null);
  assert.deepEqual(verifiers(), []);
});

test("si la red falla justo después del canje, se insiste y se entra", async () => {
  const code = app.server.approveOAuth(await start(), userId);
  app.fail({ match: "GET /auth/v1/user", action: "drop", times: 1 });
  assert.equal(await oauth.finishOAuth(code), null);
  assert.equal((await session()).user.id, userId);
});

test("cerrar sesión borra también un intento a medias", async () => {
  await start();
  await authClient.logout();
  assert.deepEqual(verifiers(), []);
});

test("la recuperación de contraseña pedida desde Android sigue sin PKCE: el correo se abre en el navegador", async () => {
  assert.equal((await supabase.auth.resetPasswordForEmail("facebook@fiao.test")).error, null);
  assert.deepEqual(verifiers(), []);
});
