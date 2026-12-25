// Arranca el código REAL de src/ dentro de Node, hablando con un Supabase simulado cuyo SQL también es el real.
//   const app = await startApp({ native: true });   // native = app Android (cola offline); false = web
//   const { addClient } = await app.load("api/clientsApi");
// Cada archivo de pruebas corre en su propio proceso, así que web y Android van en archivos distintos.
import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createDb } from "./localDb.mjs";
import { startFakeSupabase } from "./fakeSupabase.mjs";
import { indexedDbInMemory } from "./memoryIndexedDb.mjs";

const SRC = new URL("../../src/", import.meta.url);
const ANON_KEY = "local-anon-key";

// "@/x" -> src/x(.js|.jsx|/index.js), como el alias de Vite.
function resolveAlias(specifier) {
  const url = new URL(specifier.slice(2), SRC);
  const path = fileURLToPath(url);
  if (existsSync(path)) return statSync(path).isDirectory() ? `${url.href}/index.js` : url.href;
  return existsSync(`${path}.js`) ? `${url.href}.js` : `${url.href}.jsx`;
}

function installLoader({ url, native }) {
  globalThis.__TEST_ENV__ = { VITE_SUPABASE_URL: url, VITE_SUPABASE_ANON_KEY: ANON_KEY };
  registerHooks({
    resolve: (specifier, context, next) =>
      specifier.startsWith("@/") ? { url: resolveAlias(specifier), shortCircuit: true } : next(specifier, context),
    load(moduleUrl, context, next) {
      if (moduleUrl.endsWith("/src/native/useIsNative.js")) {
        return { format: "module", shortCircuit: true, source: `export const IS_NATIVE = ${native}; export const useIsNative = () => IS_NATIVE;` };
      }
      const result = next(moduleUrl, context);
      if (!moduleUrl.endsWith("/src/lib/env.js")) return result;
      return { ...result, source: String(result.source).replaceAll("import.meta.env", "globalThis.__TEST_ENV__") };
    },
  });
}

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, String(value)),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: (i) => [...values.keys()][i] ?? null,
    get length() { return values.size; },
  };
}

function installBrowser() {
  const define = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  const events = new EventTarget();
  define("window", globalThis);
  for (const name of ["addEventListener", "removeEventListener", "dispatchEvent"]) define(name, events[name].bind(events));
  define("document", Object.assign(new EventTarget(), { visibilityState: "visible" }));
  define("localStorage", memoryStorage());
  define("sessionStorage", memoryStorage());
  define("navigator", { onLine: true, userAgent: "node" });
  define("location", { href: "http://localhost/", origin: "http://localhost", pathname: "/", search: "", hash: "", assign() {}, replace() {}, reload() {} });
  define("indexedDB", indexedDbInMemory());
  // Supabase abre un canal entre pestañas y revisa la sesión cada rato: aquí impedirían que el proceso termine.
  define("BroadcastChannel", undefined);
  const { setInterval: every } = globalThis;
  define("setInterval", (...args) => every(...args).unref());
}

export async function startApp({ native = false } = {}) {
  const db = await createDb();
  const server = await startFakeSupabase({ db });
  installBrowser();
  installLoader({ url: server.url, native });
  const load = (path) => import(`@/${path}`);
  return {
    db, server, load,
    addUser: (email) => server.addUser(email, "clave-de-prueba"),
    signIn: async (email) => (await load("api/authClient")).authClient.loginViaEmailPassword(email, "clave-de-prueba"),
    // Fallos de red: [{ match, action: "drop" | "status" | "lose-response", times }]. Sin argumentos, todo vuelve a ir bien.
    fail: (...faults) => server.faults.splice(0, server.faults.length, ...faults),
    calls: (match) => server.requests.filter((r) => new RegExp(match).test(`${r.method} ${r.path}`)),
    rows: async (sql, params) => (await db.query(sql, params)).rows,
    // La caché de TanStack Query deja temporizadores de 5 minutos que mantendrían vivo el proceso.
    stop: async () => {
      (await load("lib/query-client")).queryClientInstance.clear();
      await server.close();
    },
  };
}

export async function until(check, message = "no se cumplió a tiempo", ms = 5000) {
  const limit = Date.now() + ms;
  while (Date.now() < limit) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(message);
}
