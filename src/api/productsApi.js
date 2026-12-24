// Conversaciones con la base de datos sobre productos y ventas fiadas.
import { supabase } from "@/api/supabaseClient";
import { mutate, newId, readOrLocal } from "@/offline";
import { insertOnce, unconfirmed, updateOne } from "@/api/writes";
import { ApiError, isMissingFunction, isNetworkError, toApiError } from "@/lib/apiError";
import { changedFields } from "@/lib/changedFields";
import { fetchAllPages } from "@/lib/supabasePagination";

// Cuando cambia el inventario hay que refrescar estas pantallas.
export const PRODUCT_KEYS = [["products"], ["dashboard"]];

// Productos activos (los archivados no salen).
const withNumbers = (p) => ({ ...p, price: Number(p.price), stock: Number(p.stock), min_stock: Number(p.min_stock) });

async function fetchProductsRemote() {
  const data = await fetchAllPages((from, to) =>
    supabase.from("products").select("id, name, category, price, stock, unit, min_stock, image_url")
      .eq("archived", false).order("name").order("id").range(from, to)
  );
  return data.map(withNumbers);
}

export function fetchProducts() {
  return readOrLocal(fetchProductsRemote, (local) =>
    local.products
      .filter((p) => !p.archived)
      .sort((a, b) => String(a.name).localeCompare(String(b.name)))
      .map(withNumbers)
  );
}

// request_id: la pantalla genera uno por alta y lo repite si el usuario reintenta (así no se duplica el producto).
/** @param {{ request_id?: string, [field: string]: any }} product */
export async function addProduct({ request_id, ...values }) {
  const id = request_id || newId();
  return mutate({ type: "product.create", table: "products", record_id: id, group: `products:${id}`, payload: values }, () =>
    insertOnce("products", { id, ...values })
  );
}

// before = el producto tal como se abrió. Solo se envían los campos que cambiaron:
// así, corregir un nombre no pisa el stock que otra venta acaba de descontar.
export async function editProduct(before, values) {
  const changes = changedFields(before, values);
  if (!Object.keys(changes).length) return undefined;
  const { id } = before;
  return mutate({ type: "product.update", table: "products", record_id: id, group: `products:${id}`, payload: changes }, () =>
    updateOne("products", id, changes)
  );
}

// Un producto que ya se vendió no se borra: se archiva (las ventas pasadas conservan su historial).
export async function archiveProduct(id) {
  return mutate({ type: "product.archive", table: "products", record_id: id, group: `products:${id}`, payload: {} }, () =>
    updateOne("products", id, { archived: true })
  );
}

// Registra una venta fiada completa en un solo paso: el fiado, sus productos y el descuento de stock.
// Si algo falla (poco stock, límite excedido), no se guarda NADA.
// items = [{ product_id, quantity }]
// request_id: clave de idempotencia. El servidor guarda la venta con ese id; repetirla no duplica el fiado ni el descuento de stock.
// La pantalla debe generarla una vez por venta y reutilizarla si el usuario reintenta.
export async function registerFiadoSale({ client_id, items, due_date, note, request_id }) {
  const requestId = request_id || newId();
  return mutate(
    {
      type: "sale.fiado",
      table: "credit_entries",
      record_id: requestId,
      group: `clients:${client_id}`,
      payload: { client_id, items, due_date: due_date || null, note: note?.trim() || null },
    },
    async () => {
      const args = { p_client_id: client_id, p_items: items, p_due_date: due_date || null, p_note: note?.trim() || null };
      const { error, status } = await supabase.rpc("register_fiado_sale", { ...args, p_request_id: requestId });
      if (!error) return;
      if (isMissingFunction(error)) {
        console.error("Falta la función segura de ventas: hay que aplicar supabase/migrations/003_sync_and_archive_guards.sql.");
        throw new ApiError("Credit sales are not available right now. Contact support.");
      }
      if (isNetworkError(error)) throw unconfirmed(error);
      throw toApiError(error, status);
    }
  );
}
