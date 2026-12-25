// Qué botones de acceso funcionan hoy. Supabase lo publica sin necesidad de cuenta en /auth/v1/settings.
// "Activo" no garantiza que las claves del proveedor sean correctas: eso solo lo prueba un acceso real.
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_CONFIGURED } from "@/lib/env";
import { createSupabaseFetch } from "@/lib/supabaseFetch";

const KNOWN_KEY = "fiao:auth-providers";

// Plazo corto: el correo ya se puede usar y no conviene que los botones aparezcan tarde y muevan el formulario.
const settingsFetch = createSupabaseFetch({ anonKey: SUPABASE_ANON_KEY, hasStoredSession: () => false, timeoutMs: 5000 });

// Lanza un error si no se pudo averiguar: no es lo mismo que "no hay ninguno activo" ([]).
export async function fetchActiveProviders() {
  if (!SUPABASE_CONFIGURED) throw new Error("Supabase is not configured");
  const response = await settingsFetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_ANON_KEY } });
  if (!response.ok) throw new Error(`Auth settings: ${response.status}`);
  const { external } = await response.json();
  if (!external || typeof external !== "object") throw new Error("Auth settings: unexpected answer");
  const active = Object.keys(external).filter((id) => external[id] === true);
  try {
    localStorage.setItem(KNOWN_KEY, JSON.stringify(active));
  } catch { /* sin almacenamiento solo se pierde el atajo */ }
  return active;
}

// Última respuesta válida en este equipo: evita la espera y no deja fuera a quien entra con Google si la consulta falla.
export function lastKnownProviders() {
  try {
    const known = JSON.parse(localStorage.getItem(KNOWN_KEY));
    return Array.isArray(known) ? known : null;
  } catch {
    return null;
  }
}
