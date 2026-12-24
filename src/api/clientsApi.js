// Aquí están TODAS las conversaciones con la base de datos sobre clientes.
// Las pantallas no hablan con Supabase directamente: llaman a estas funciones.
import { supabase } from "@/api/supabaseClient";
import { computeClientStats, parseLimit } from "@/lib/credit";
import { changedFields } from "@/lib/changedFields";
import { fetchAllPages } from "@/lib/supabasePagination";
import { insertOnce, updateOne } from "@/api/writes";
import { mutate, newId, readOrLocal } from "@/offline";

// Al cambiar un cliente se refrescan todas las pantallas que muestran su nombre, su límite o su deuda.
export const CLIENT_KEYS = [["clients"], ["credit"], ["dashboard"], ["reports"]];

// Une cada cliente con su saldo, estado y compras (sirve igual para datos del servidor o locales).
function buildClients(clientRows, entryRows) {
  const byClient = new Map();
  for (const e of entryRows) {
    if (!byClient.has(e.client_id)) byClient.set(e.client_id, []);
    byClient.get(e.client_id).push(e);
  }
  return clientRows.map((c) => ({
    ...c,
    ...computeClientStats(byClient.get(c.id) || []),
  }));
}

async function fetchClientsRemote() {
  const [clientRows, entryRows] = await Promise.all([
    fetchAllPages((from, to) =>
      supabase.from("clients").select("id, name, phone, credit_limit, created_at")
        .eq("archived", false).order("name").order("id").range(from, to)
    ),
    fetchAllPages((from, to) =>
      supabase.from("credit_entries").select("id, client_id, kind, amount, due_date, created_at")
        .order("created_at", { ascending: true }).order("id").range(from, to)
    ),
  ]);
  return buildClients(clientRows, entryRows);
}

// Lista de clientes (sin archivados) con su saldo, estado y compras ya calculados.
export function fetchClients() {
  return readOrLocal(fetchClientsRemote, (local) =>
    buildClients(
      local.clients.filter((c) => !c.archived).sort((a, b) => String(a.name).localeCompare(String(b.name))),
      local.entries
    )
  );
}

const cleanLimit = (v) => {
  const n = parseLimit(v);
  return n === null || Number.isNaN(n) ? null : n;
};

// request_id: la pantalla genera uno por alta y lo repite si el usuario reintenta (así no se duplica el cliente).
/** @param {{ name: string, phone?: string, credit_limit?: string | number | null, request_id?: string }} client */
export async function addClient({ name, phone, credit_limit, request_id }) {
  const values = { name: name.trim(), phone: phone?.trim() || null, credit_limit: cleanLimit(credit_limit) };
  const id = request_id || newId();
  return mutate({ type: "client.create", table: "clients", record_id: id, group: `clients:${id}`, payload: values }, () =>
    insertOnce("clients", { id, ...values })
  );
}

// before = el cliente tal como se abrió: solo se envían los campos que cambiaron.
export async function editClient(before, { name, phone, credit_limit }) {
  const values = { name: name.trim(), phone: phone?.trim() || null, credit_limit: cleanLimit(credit_limit) };
  const changes = changedFields(before, values);
  if (!Object.keys(changes).length) return undefined;
  const { id } = before;
  return mutate({ type: "client.update", table: "clients", record_id: id, group: `clients:${id}`, payload: changes }, () =>
    updateOne("clients", id, changes)
  );
}

// Un cliente con historial no se borra: se archiva (deja de salir en la lista).
export async function archiveClient(id) {
  return mutate({ type: "client.archive", table: "clients", record_id: id, group: `clients:${id}`, payload: {} }, () =>
    updateOne("clients", id, { archived: true })
  );
}

// Anota que se mandó un recordatorio (para no repetirlo seguido).
export async function logReminder({ client_id, message }) {
  const id = newId();
  return mutate(
    { type: "reminder.log", table: "reminders", record_id: id, group: `clients:${client_id}`, payload: { client_id, message } },
    () => insertOnce("reminders", { id, client_id, message, channel: "whatsapp" })
  );
}
