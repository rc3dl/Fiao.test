// Supabase simulado con datos inventados, para ver y probar la app sin tocar ningún proyecto real.
//   npm run dev:sandbox  -> este servidor + la web en http://127.0.0.1:5199
// Cuentas: demo@fiao.test (con datos), vacio@fiao.test (sin datos), nuevo@fiao.test (sin configurar).
import { createDb } from "./localDb.mjs";
import { startFakeSupabase } from "./fakeSupabase.mjs";
import { seedDemo } from "./seed.mjs";

export const API_PORT = 54399;
export const WEB_PORT = 5199;
const PASSWORD = "demo-pass-123";

const db = await createDb();

async function newAccount({ email, kind = "demo" }) {
  const id = await api.addUser(email, PASSWORD, kind === "nuevo" ? {} : { metadata: { fiao_tour_v1: true } });
  if (kind === "demo") await seedDemo(db, id);
  if (kind === "vacio") await db.query("update public.profiles set full_name = 'Persona Vacía', store_name = 'Tienda Vacía' where id = $1", [id]);
  return { email, password: PASSWORD };
}

const api = await startFakeSupabase({ db, port: API_PORT, log: process.argv.includes("--log"), newAccount });
for (const kind of ["demo", "vacio", "nuevo"]) await newAccount({ email: `${kind}@fiao.test`, kind });
console.log(`Supabase simulado: ${api.url}  (clave de las cuentas de prueba: ${PASSWORD})`);

if (process.argv.includes("--web")) {
  process.env.VITE_SUPABASE_URL = api.url;
  process.env.VITE_SUPABASE_ANON_KEY = "local-anon-key";
  const { createServer } = await import("vite");
  // base "/": en GitHub Actions la web se publica bajo /<repositorio>/ y las pruebas abren rutas desde la raíz.
  const web = await createServer({ base: "/", server: { port: WEB_PORT, host: "127.0.0.1", strictPort: true, forwardConsole: false } });
  await web.listen();
  web.printUrls();
}
