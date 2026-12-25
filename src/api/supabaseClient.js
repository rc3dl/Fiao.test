import { isPasswordLink } from "@/lib/authLink"; // primero: lee el enlace de recuperación antes de que supabase-js limpie la dirección
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_CONFIGURED } from "@/lib/env";
import { readStoredSession } from "@/lib/network";
import { createSupabaseFetch } from "@/lib/supabaseFetch";
import { withBase } from "@/lib/withBase";

if (!SUPABASE_CONFIGURED) {
  console.error("Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY: copia .env.example a .env.local y vuelve a compilar.");
}

// Si Supabase no admite la dirección de retorno, deja a la persona en la portada (pasa con el enlace que pide la app
// Android). El enlace se lleva al formulario antes de crear el cliente y de que el router lea la dirección.
if (typeof window !== "undefined" && isPasswordLink(window.location.href)) {
  const { search, hash } = window.location;
  window.history.replaceState(null, "", withBase("/reset-password") + search + hash);
}

const anonKey = SUPABASE_ANON_KEY || "placeholder-anon-key";

export const supabase = createClient(SUPABASE_URL || "https://placeholder.supabase.co", anonKey, {
  global: { fetch: createSupabaseFetch({ anonKey, hasStoredSession: () => Boolean(readStoredSession()) }) },
  // Los reintentos los decide la app (TanStack Query en las lecturas, la cola en Android): así se sabe antes que no hay red.
  db: { retry: false },
});
