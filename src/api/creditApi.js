// Conversaciones con la base de datos para la pantalla Credit (fiados, pagos y ajustes).
import { supabase } from "@/api/supabaseClient";
import { computeClientStats } from "@/lib/credit";
import { fetchAllPages } from "@/lib/supabasePagination";
import { currentUser } from "@/api/session";
import { insertOnce } from "@/api/writes";
import { unwrap } from "@/lib/apiError";
import { mutate, newId, readOrLocal } from "@/offline";

// Cuando se registra un fiado o un pago hay que refrescar todas estas pantallas.
export const LEDGER_KEYS = [["credit"], ["clients"], ["dashboard"], ["reports"]];

const DEFAULT_SETTINGS = { default_credit_limit: 100, default_due_days: 15, auto_block: true, notifications_enabled: true };

// Convierte la fila del perfil en los ajustes del negocio (con valores por defecto).
function settingsFromProfile(data) {
  return {
    default_credit_limit: Number(data?.default_credit_limit ?? DEFAULT_SETTINGS.default_credit_limit),
    default_due_days: Number(data?.default_due_days ?? DEFAULT_SETTINGS.default_due_days),
    auto_block: data?.auto_block ?? DEFAULT_SETTINGS.auto_block,
    notifications_enabled: data?.notifications_enabled ?? DEFAULT_SETTINGS.notifications_enabled,
  };
}

async function fetchSettingsRemote() {
  // Si no se pueden leer, se avisa. Devolver los valores por defecto haría que se guardaran encima de los reales.
  const user = await currentUser();
  const response = await supabase
    .from("profiles")
    .select("default_credit_limit, default_due_days, auto_block, notifications_enabled")
    .eq("id", user.id)
    .maybeSingle();
  return settingsFromProfile(unwrap(response));
}

// Ajustes del negocio (límite por defecto, plazo y bloqueo automático).
export function fetchSettings() {
  return readOrLocal(fetchSettingsRemote, (local) => settingsFromProfile(local.profile));
}

// Arma lo que muestra la pantalla Credit a partir de las filas (sirve igual para datos del servidor o locales).
function buildLedger(clientRows, entryRows, settings) {
  const byClient = new Map();
  for (const e of entryRows) {
    if (!byClient.has(e.client_id)) byClient.set(e.client_id, []);
    byClient.get(e.client_id).push(e);
  }
  const names = {};
  const clients = [];
  const archived = []; // no salen en las pantallas, pero su historial es parte de la libreta
  for (const c of clientRows) {
    names[c.id] = c.name;
    (c.archived ? archived : clients).push({ ...c, ...computeClientStats(byClient.get(c.id) || []) });
  }
  return { clients, archived, entries: entryRows, names, settings };
}

async function fetchLedgerRemote() {
  const [clientRows, entryRows, settings] = await Promise.all([
    fetchAllPages((from, to) =>
      supabase.from("clients").select("id, name, phone, credit_limit, archived, created_at")
        .order("name").order("id").range(from, to)
    ),
    fetchAllPages((from, to) =>
      supabase.from("credit_entries").select("id, client_id, kind, amount, description, due_date, created_at")
        .order("created_at", { ascending: false }).order("id").range(from, to)
    ),
    fetchSettings(),
  ]);
  return buildLedger(clientRows, entryRows, settings);
}

// Todo lo que necesita la pantalla Credit en una sola carga.
export function fetchLedger() {
  return readOrLocal(fetchLedgerRemote, (local) =>
    buildLedger(
      [...local.clients].sort((a, b) => String(a.name).localeCompare(String(b.name))),
      local.entries,
      settingsFromProfile(local.profile)
    )
  );
}

// Registrar un fiado. La base de datos vuelve a comprobar el límite y pone la fecha límite si falta.
// request_id: clave de idempotencia. La pantalla la repite si el usuario reintenta, para no anotar la deuda dos veces.
/** @param {{ client_id: string, amount: number, description?: string, due_date?: string, request_id?: string }} fiado */
export async function addFiado({ client_id, amount, description, due_date, request_id }) {
  const id = request_id || newId();
  const values = { client_id, amount, description: description?.trim() || null, due_date: due_date || null };
  return mutate(
    { type: "credit.fiado", table: "credit_entries", record_id: id, group: `clients:${client_id}`, payload: values },
    () => insertOnce("credit_entries", { id, kind: "fiado", ...values })
  );
}

// Registrar un pago. La base de datos comprueba que no sea mayor que la deuda.
/** @param {{ client_id: string, amount: number, description?: string, request_id?: string }} payment */
export async function addPayment({ client_id, amount, description, request_id }) {
  const id = request_id || newId();
  const values = { client_id, amount, description: description?.trim() || null };
  return mutate(
    { type: "credit.pago", table: "credit_entries", record_id: id, group: `clients:${client_id}`, payload: values },
    () => insertOnce("credit_entries", { id, kind: "pago", ...values })
  );
}

// Guardar un ajuste del negocio en el perfil (en Android entra por la cola, como todo lo demás).
async function saveProfile(values) {
  const { id } = await currentUser();
  return mutate({ type: "profile.update", table: "profiles", record_id: id, group: `profiles:${id}`, payload: values }, async () => {
    unwrap(await supabase.from("profiles").upsert({ id, ...values }));
  });
}

// Guardar el interruptor de "Automatic Blocking" (es un ajuste del negocio).
export const saveAutoBlock = (value) => saveProfile({ auto_block: value });

// Guardar las reglas de crédito del negocio (Profile): límite por defecto, días para pagar y bloqueo.
export const saveSettings = (values) => saveProfile(values);
