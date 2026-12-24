// Ayudas para reconocer fallos de conexión y leer la sesión guardada en el dispositivo.
import { SUPABASE_URL } from "@/lib/env";
import { isNetworkError, isTransientError } from "@/lib/apiError";

export { isNetworkError, isTransientError };

// Nombre con el que supabase-js guarda la sesión: sb-<proyecto>-auth-token.
const sessionKey = () => `sb-${new URL(SUPABASE_URL).hostname.split(".")[0]}-auth-token`;

// Sesión que Supabase guarda en el dispositivo. Se puede leer sin internet.
export function readStoredSession() {
  try {
    const raw = localStorage.getItem(sessionKey());
    const session = raw ? JSON.parse(raw) : null;
    return session?.user ? session : null;
  } catch {
    return null;
  }
}

// Borra la sesión del dispositivo aunque no haya internet.
// signOut() no la borra si la petición falla: sin esto, "Cerrar sesión" sin red no la cerraba.
export function clearStoredSession() {
  try {
    const key = sessionKey();
    for (const name of [key, `${key}-user`, `${key}-code-verifier`]) localStorage.removeItem(name);
  } catch {
    /* sin almacenamiento no hay nada que borrar */
  }
}
