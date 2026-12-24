// Escrituras seguras frente a respuestas perdidas.
import { supabase } from "@/api/supabaseClient";
import { ApiError, GONE_MESSAGE, OFFLINE_MESSAGE, UNCONFIRMED_MESSAGE, isNetworkError, toApiError } from "@/lib/apiError";

// Error de una escritura cuya respuesta no llegó. Si el equipo no tiene red, es seguro que no salió;
// en otro caso pudo guardarse, y hay que decirlo así.
export function unconfirmed(error) {
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  return new ApiError(offline ? OFFLINE_MESSAGE : UNCONFIRMED_MESSAGE, { network: true, detail: error.message });
}

// Inserta una fila con un id elegido por la app.
// Si la respuesta se perdió, repetir con el MISMO id no duplica: se comprueba si la fila ya existe.
// (La comprobación hace falta porque los triggers de límite y deuda responden antes que la clave duplicada.)
export async function insertOnce(table, row) {
  const { error, status } = await supabase.from(table).insert(row);
  if (!error) return;
  const found = await supabase.from(table).select("id").eq("id", row.id).maybeSingle();
  if (found.data?.id === row.id) return;
  if (isNetworkError(error)) throw unconfirmed(error);
  throw toApiError(error, status);
}

// Actualiza una fila propia. Si ya no existe avisa, en vez de darlo por hecho.
export async function updateOne(table, id, values) {
  const { data, error, status } = await supabase.from(table).update(values).eq("id", id).select("id");
  if (error) throw toApiError(error, status);
  if (!data?.length) throw new ApiError(GONE_MESSAGE, { status: 404 });
}
