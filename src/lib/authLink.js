// Lee con qué enlace de Supabase Auth se abrió la web: recuperación de contraseña o un fallo del proveedor.
// Hay que leerlo al arrancar: supabase-js limpia la dirección en cuanto procesa el enlace.

// Devuelve { recovery, error }. `error` es una clave de traducción, nunca el texto que llega en el enlace
// (cualquiera puede escribir una dirección con el mensaje que quiera).
export function parseAuthLink(href) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return { recovery: false, error: null };
  }
  const hash = new URLSearchParams(url.hash.replace(/^#/, ""));
  const get = (name) => hash.get(name) ?? url.searchParams.get(name);
  const failed = get("error") || get("error_code");
  let error = null;
  if (failed) {
    if (/expired|otp/i.test(`${get("error_code")} ${get("error_description")}`)) error = "This link has expired. Ask for a new one.";
    else if (/access_denied/i.test(failed)) error = "Sign-in was cancelled.";
    else error = "We could not complete the sign-in with that provider. Try again.";
  }
  // Sin token no hay nada que comprobar: valdría la sesión que ya estuviera abierta, quizá de otra cuenta.
  return { recovery: !failed && get("type") === "recovery" && Boolean(hash.get("access_token")), error };
}

// ¿Es un enlace para cambiar la contraseña, vigente o caducado? otp_expired solo llega de enlaces de correo:
// el registro usa un código escrito a mano.
export function isPasswordLink(href) {
  return parseAuthLink(href).recovery || /[#?&]error_code=otp_expired(&|$)/.test(href);
}

export const AUTH_LINK = typeof window === "undefined" ? { recovery: false, error: null } : parseAuthLink(window.location.href);

// La recuperación se recuerda en esta pestaña: así recargar la página no invalida el enlace a medio usar.
const KEY = "fiao:recovery";
export const recovery = {
  start() {
    try { sessionStorage.setItem(KEY, "1"); } catch { /* almacenamiento opcional */ }
  },
  active() {
    if (AUTH_LINK.recovery) return true;
    try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; }
  },
  finish() {
    try { sessionStorage.removeItem(KEY); } catch { /* almacenamiento opcional */ }
  },
};
if (AUTH_LINK.recovery) recovery.start();
else if (AUTH_LINK.error) recovery.finish(); // un enlace fallido no aprovecha la marca de otro anterior
