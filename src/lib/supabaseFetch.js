// fetch que usa supabase-js en toda la app. Añade dos protecciones:
//   1. Límite de tiempo: con señal que no responde, una petición no puede quedarse colgada para siempre.
//   2. Si la sesión guardada no se pudo renovar, supabase-js seguiría consultando con la clave pública.
//      RLS respondería [] sin error y la app creería que el comercio no tiene datos. Se trata como fallo de red.
// Puro: todo lo externo se inyecta, así se prueba con Node.

export const REQUEST_TIMEOUT_MS = 20000;

const PUBLIC_TABLES = /\/rest\/v1\/app_releases(\?|$)/; // lo único que se lee sin cuenta

export function createSupabaseFetch({
  anonKey,
  hasStoredSession,
  fetchImpl = (input, init) => fetch(input, init),
  timeoutMs = REQUEST_TIMEOUT_MS,
}) {
  return async function supabaseFetch(input, init = {}) {
    const url = String(input?.url ?? input);
    if (url.includes("/rest/v1/") && !PUBLIC_TABLES.test(url)) {
      const authorization = new Headers(init.headers).get("Authorization");
      const anonymous = !authorization || authorization === `Bearer ${anonKey}`;
      if (anonymous && hasStoredSession()) throw new TypeError("Network request failed: the session could not be renewed");
    }

    const controller = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);
    const onAbort = () => controller.abort(init.signal.reason);
    if (init.signal?.aborted) onAbort();
    else init.signal?.addEventListener("abort", onAbort, { once: true });

    try {
      const response = await fetchImpl(input, { ...init, signal: controller.signal });
      // El cuerpo también cuenta: una respuesta a medias no debe dejar la pantalla esperando.
      const body = response.status === 204 || response.status === 304 ? null : await response.arrayBuffer();
      return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
    } catch (error) {
      if (timedOut) throw new TypeError("Network request timed out");
      throw error;
    } finally {
      clearTimeout(timer);
      init.signal?.removeEventListener("abort", onAbort);
    }
  };
}
