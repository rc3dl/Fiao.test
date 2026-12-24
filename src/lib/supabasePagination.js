import { toApiError } from "./apiError.js";

// Descarga todas las páginas de una consulta Supabase sin truncar los resultados.
export const SUPABASE_PAGE_SIZE = 500;

export async function fetchAllPages(buildPage, pageSize = SUPABASE_PAGE_SIZE) {
  if (typeof buildPage !== "function") throw new TypeError("buildPage must be a function.");
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError("pageSize must be a positive integer.");

  const rows = [];
  // Si otro equipo guarda algo entre dos páginas, las filas se corren y una puede llegar dos veces: se cuenta una sola.
  const seen = new Set();
  for (let from = 0; ; from += pageSize) {
    const { data, error, status } = await buildPage(from, from + pageSize - 1);
    if (error) throw toApiError(error, status);
    const page = Array.isArray(data) ? data : [];
    for (const row of page) {
      if (row?.id !== undefined && seen.has(row.id)) continue;
      seen.add(row?.id);
      rows.push(row);
    }
    if (page.length < pageSize) return rows;
  }
}
