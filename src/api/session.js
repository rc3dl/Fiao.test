// Usuario de la sesión actual, sin hacer una llamada extra al servidor.
import { supabase } from "@/api/supabaseClient";
import { readStoredSession } from "@/lib/network";
import { ApiError, SESSION_MESSAGE } from "@/lib/apiError";

export async function currentUser() {
  const stored = readStoredSession()?.user;
  if (stored) return stored;
  // Navegadores sin localStorage: supabase-js guarda la sesión en memoria.
  const { data } = await supabase.auth.getSession();
  if (data?.session?.user) return data.session.user;
  throw new ApiError(SESSION_MESSAGE, { status: 401 });
}
