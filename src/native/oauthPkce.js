// Entrar en Android con un proveedor que no sea Google, con PKCE. Hoy no se ofrece ninguno (ver OAuthOptions.jsx).
// La vuelta llega por com.fiao.panama://auth, un enlace que otra app instalada también podría registrar. Antes traía la sesión
// entera; ahora trae un código de un solo uso que no vale nada sin la clave que guarda este teléfono.
// Es un cliente aparte porque la recuperación de contraseña se pide aquí y se termina en el navegador, que no tendría esa clave.
import { AuthClient } from "@supabase/supabase-js";
import { supabase } from "@/api/supabaseClient";
import { NATIVE_REDIRECT, SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/env";
import { isTransientError } from "@/lib/network";
import { createSupabaseFetch } from "@/lib/supabaseFetch";

const KEY = "fiao-oauth";
const isVerifier = (name) => name.startsWith(KEY) && name.endsWith("-code-verifier");

// La clave va a localStorage porque Android puede cerrar la app mientras el navegador está delante. La sesión, nunca.
const memory = new Map();
const storage = {
  getItem: (name) => (isVerifier(name) ? localStorage.getItem(name) : (memory.get(name) ?? null)),
  setItem: (name, value) => (isVerifier(name) ? localStorage.setItem(name, value) : void memory.set(name, value)),
  removeItem: (name) => (isVerifier(name) ? localStorage.removeItem(name) : void memory.delete(name)),
};

// No se llama nunca a su signOut(): cerraría también la sesión que se acaba de entregar al cliente principal.
let client;
const oauthClient = () =>
  (client ??= new AuthClient({
    url: `${SUPABASE_URL}/auth/v1`,
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
    fetch: createSupabaseFetch({ anonKey: SUPABASE_ANON_KEY, hasStoredSession: () => false }),
    storageKey: KEY,
    storage,
    flowType: "pkce",
    autoRefreshToken: false,
    detectSessionInUrl: false,
  }));

// Borra lo que quede de un intento: supabase-js guarda la clave con tres nombres y al canjear solo quita uno.
export function forgetOAuth() {
  memory.clear();
  try {
    const names = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const name of names) if (isVerifier(name)) localStorage.removeItem(name);
  } catch {
    /* sin almacenamiento no hay nada que borrar */
  }
}

// Dirección del proveedor que se abre en el navegador.
export async function startOAuth(provider) {
  forgetOAuth();
  const options = { redirectTo: NATIVE_REDIRECT, skipBrowserRedirect: true, ...(provider === "azure" && { scopes: "email" }) };
  const { data, error } = await oauthClient().signInWithOAuth({ provider, options });
  // Sin WebCrypto, supabase-js mandaría la clave a la vista ("plain"): se prefiere no entrar.
  if (!error && new URL(data.url).searchParams.get("code_challenge_method") !== "s256") {
    forgetOAuth();
    return { error: new Error("PKCE needs SHA-256") };
  }
  return { url: data?.url, error };
}

// Cambia el código por la sesión y se la da al cliente principal. Devuelve el error, o null.
export async function finishOAuth(code) {
  try {
    const { data, error } = await oauthClient().exchangeCodeForSession(code);
    if (error) return error;
    const { access_token, refresh_token } = data.session;
    // El código ya está gastado: si se corta la red justo ahora, se insiste en vez de obligar a empezar otra vez.
    for (let attempt = 1; ; attempt += 1) {
      const { error: failed } = await supabase.auth.setSession({ access_token, refresh_token });
      if (!failed || attempt === 3 || !isTransientError(failed)) return failed;
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  } finally {
    forgetOAuth();
  }
}
