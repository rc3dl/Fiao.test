// Lectura estricta del enlace con el que vuelve el inicio de sesión de un proveedor a la app Android.
// Puro: no toca la red ni el navegador. Nunca devuelve tokens dentro de mensajes de error.

// ¿Este teléfono pidió entrar hace poco? Cualquier app puede abrir un enlace com.fiao.panama://auth, también con la sesión
// de otra persona: si nadie tocó "Continuar con…", el retorno se ignora.
export const OAUTH_STARTED_KEY = "fiao:oauth-started";
const OAUTH_WINDOW_MS = 15 * 60 * 1000;
export function isOAuthExpected(startedAt, now = Date.now()) {
  const started = Number(startedAt);
  return started > 0 && now >= started && now - started < OAUTH_WINDOW_MS;
}

// Devuelve { kind: "ignore" } si el enlace no es el de retorno esperado,
// { kind: "code", code } con el código de un solo uso, o { kind: "error" } si el proveedor informó un fallo.
// Un enlace que trae una sesión ya hecha (tokens) no se acepta: FIA'O no la pidió así.
export function parseNativeAuthReturn(raw, redirect = "com.fiao.panama://auth") {
  let url;
  let expected;
  try {
    url = new URL(String(raw));
    expected = new URL(redirect);
  } catch {
    return { kind: "ignore" };
  }
  // Esquema, host y ruta EXACTOS (nada de prefijos como com.fiao.panama://auth.evil ni com.fiao.panama://authx)
  if (url.protocol !== expected.protocol || url.host !== expected.host || url.username || url.password || url.port) return { kind: "ignore" };
  if (url.pathname !== "" && url.pathname !== "/") return { kind: "ignore" };

  // En la consulta, no en el fragmento: Facebook añade "#_=_" al final.
  const params = new URLSearchParams(url.search);
  const code = params.get("code");
  return code && !params.get("error") ? { kind: "code", code } : { kind: "error" };
}
