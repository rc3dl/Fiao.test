// Funcionamiento sin conexión de la app Android: copia local de los datos, cola de cambios y sincronización.
// En la web (IS_NATIVE = false) nada de esto actúa: las funciones llaman directo a Supabase como siempre.
import { supabase } from "@/api/supabaseClient";
import { fetchAllPages } from "@/lib/supabasePagination";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "@/lib/env";
import { IS_NATIVE } from "@/native/useIsNative";
import { queryClientInstance } from "@/lib/query-client";
import { isNetworkError, isTransientError, readStoredSession } from "@/lib/network";
import { isMissingFunction, toApiError } from "@/lib/apiError";
import { createEngine, NetworkError, TransientError } from "@/offline/engine";
import { defaultDueDate } from "@/lib/businessDate";
import { applyPending } from "@/offline/overlay";
import { createIdbStorage, getMirror, putMirror, wipeMirror } from "@/offline/idb";

const TABLES = ["clients", "products", "credit_entries", "profiles"];
const PULL_EVERY_MS = 5 * 60 * 1000;
const TICK_MS = 20 * 1000;

export const newId = () => crypto.randomUUID();

// ---------- estado visible para la interfaz ----------
const EMPTY = { storageUnavailable: false, ready: false, online: true, flushing: false, pending: 0, conflicts: 0, rejected: 0, lastSyncAt: null, pulledAt: null, ops: [] };
let published = EMPTY;
const listeners = new Set();
const publish = (patch) => {
  published = { ...published, ...patch };
  listeners.forEach((fn) => fn());
};
export const subscribeSync = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getSyncSnapshot = () => published;

let current = null; // { userId, engine, storage, mirrorAt, pulling, pullAgain, timer, cleanup }

// ¿La sesión guardada es la de esta cuenta? Un envío o una descarga nunca debe mezclarse con la cuenta siguiente.
const sessionIsOf = (userId) => readStoredSession()?.user?.id === userId;

export const getEngine = () => current?.engine ?? null;
export const hasUnsynced = () => Boolean(current?.engine.hasUnsynced());
export const hasUnresolved = () => Boolean(current?.engine.hasUnresolved());

function deviceId() {
  let id = localStorage.getItem("fiao:device");
  if (!id) {
    id = `android-${newId().slice(0, 8)}`;
    localStorage.setItem("fiao:device", id);
  }
  return id;
}

// ---------- servidor: apply_sync_op (o modo de compatibilidad si todavía no existe) ----------
let rpcMode = "unknown"; // "rpc" | "legacy"
const SESSION_PROBLEM = /jwt|not authenticated|pgrst30/i;

// Qué significa el fallo de un envío. "Rechazada" solo es la respuesta de una regla; lo demás se reintenta.
//   sin red ............... NetworkError   -> se para el envío y se espera conexión
//   servidor caído (5xx) .. TransientError -> esa operación espera su turno y las demás siguen
//   sesión sin renovar .... NetworkError   -> se reintenta cuando la sesión vuelva
function throwIfRetryable(error, status) {
  if (isNetworkError(error)) throw new NetworkError(error.message);
  if (SESSION_PROBLEM.test(`${error.code} ${error.message}`) || status === 401) throw new NetworkError("session");
  if (isTransientError(error, status)) throw new TransientError(error.message);
}

const wire = (op) => ({
  id: op.id,
  type: op.type,
  record_id: op.record_id,
  base_version: op.base_version,
  payload: op.payload,
  device_id: op.device_id,
  occurred_at: op.occurred_at,
  force: op.force,
});

async function applyRemote(op) {
  if (!sessionIsOf(op.user_id)) throw new NetworkError("session");
  if (rpcMode !== "legacy") {
    const { data, error, status } = await supabase.rpc("apply_sync_op", { p_op: wire(op) });
    if (!error) {
      rpcMode = "rpc";
      if (data.status === "rejected" && (await alreadySaved(op))) return { status: "duplicate" };
      return data.status === "duplicate" ? { ...data, version: await versionIfMine(op) } : data;
    }
    if (isMissingFunction(error)) rpcMode = "legacy";
    else {
      throwIfRetryable(error, status);
      return (await alreadySaved(op)) ? { status: "duplicate" } : { status: "rejected", message: toApiError(error, status).message };
    }
  }
  return applyLegacy(op);
}

// Altas que el modo de compatibilidad pudo guardar sin dejar constancia en audit_log. Si esa respuesta se perdió, el
// reintento por apply_sync_op choca con una regla y sale "rejected", aunque el movimiento ya esté en la cuenta.
// Las ventas no hacen falta: register_fiado_sale ya reconoce su clave.
const CREATED_IN = {
  "client.create": "clients",
  "product.create": "products",
  "credit.fiado": "credit_entries",
  "credit.pago": "credit_entries",
  "reminder.log": "reminders",
};
const cents = (amount) => Math.round(Number(amount) * 100);

async function alreadySaved(op) {
  const table = CREATED_IN[op.type];
  if (!table) return false;
  const { data, error, status } = await supabase.from(table).select("*").eq("id", op.record_id).maybeSingle();
  // Con otra cuenta, RLS respondería "no existe" sin error.
  if (!sessionIsOf(op.user_id)) throw new NetworkError("session");
  if (error) {
    throwIfRetryable(error, status);
    throw new TransientError(error.message); // sin saber si la fila existe no se puede dar por rechazada
  }
  if (!data) return false;
  const p = op.payload || {};
  if (table === "reminders") return data.client_id === p.client_id;
  if (table !== "credit_entries") return true; // un cliente o producto pudo editarse después
  return data.client_id === p.client_id && `credit.${data.kind}` === op.type && cents(data.amount) === cents(p.amount);
}

// "duplicate" = ya se había aplicado, pero la respuesta se perdió y con ella la versión nueva del registro.
// Solo se toma la versión actual si el registro sigue como lo dejó esta operación; si no, otro equipo lo cambió.
async function versionIfMine(op) {
  if (!op.type.endsWith(".update") || !["clients", "products"].includes(op.table)) return null;
  const { data } = await supabase.from(op.table).select("*").eq("id", op.record_id).maybeSingle();
  if (!data) return null;
  const same = (a, b) => String(a ?? "") === String(b ?? "") || (a != null && b != null && Number(a) === Number(b));
  return Object.entries(op.payload).every(([key, value]) => same(data[key], value)) ? data.updated_at : null;
}

// Modo de compatibilidad: sin la función nueva en Supabase. Funciona, pero sin historial central ni conflictos.
async function applyLegacy(op) {
  const p = op.payload || {};
  const done = async (query, { table = op.table, creates = false } = {}) => {
    const { data, error, status } = await query;
    if (!error) {
      // Editar algo que ya no existe no es un éxito.
      if (Array.isArray(data) && data.length === 0) return { status: "rejected", message: "This record no longer exists. Refresh the page." };
      return { status: "applied" };
    }
    throwIfRetryable(error, status);
    if (creates) {
      // Reintento de algo que sí llegó: la fila ya existe con este mismo id (los triggers protestan antes que la clave repetida).
      const found = await supabase.from(table).select("id").eq("id", op.record_id).maybeSingle();
      if (found.error) throwIfRetryable(found.error, found.status);
      if (found.data) return { status: "duplicate" };
    }
    return { status: "rejected", message: toApiError(error, status).message };
  };
  const update = (table, values) => done(supabase.from(table).update(values).eq("id", op.record_id).select("id"));
  const create = (table, row) => done(supabase.from(table).insert({ id: op.record_id, ...row }), { table, creates: true });
  const pick = (obj, keys) => Object.fromEntries(keys.filter((k) => k in obj).map((k) => [k, obj[k]]));
  switch (op.type) {
    case "client.create":
      return create("clients", { name: p.name, phone: p.phone ?? null, credit_limit: p.credit_limit ?? null });
    case "client.update":
      return update("clients", pick(p, ["name", "phone", "credit_limit"]));
    case "client.archive":
      return update("clients", { archived: true });
    case "product.create":
      return create("products", p);
    case "product.update":
      return update("products", p);
    case "product.archive":
      return update("products", { archived: true });
    case "credit.fiado":
    case "credit.pago": {
      const fiado = op.type === "credit.fiado";
      // El vencimiento por defecto se calcula con la fecha ORIGINAL de la operación (Panamá), no con la de la sincronización.
      let due = fiado ? p.due_date || null : null;
      if (fiado && !due) due = defaultDueDate(op.occurred_at, await defaultDueDays(op.user_id));
      return create("credit_entries", {
        client_id: p.client_id,
        kind: fiado ? "fiado" : "pago",
        amount: p.amount,
        description: p.description ?? null,
        due_date: due,
        created_at: op.occurred_at, // conserva la hora real del movimiento (igual que apply_sync_op)
      });
    }
    case "sale.fiado":
      return done(callFiadoSale(op, p));
    case "reminder.log":
      return create("reminders", { client_id: p.client_id, message: p.message, channel: "whatsapp", sent_at: op.occurred_at }); // la hora en que se abrió, no la del envío
    case "profile.update":
      return done(supabase.from("profiles").upsert({ id: op.record_id, ...p })); // record_id = id del usuario
    default:
      return { status: "rejected", message: toApiError({ code: "P0001", message: "Unknown operation type." }).message };
  }
}

// Días de plazo del comercio (perfil). Si no se pueden leer, 15 como en el servidor.
async function defaultDueDays(userId) {
  const { data, error, status } = await supabase.from("profiles").select("default_due_days").eq("id", userId).maybeSingle();
  if (error) throwIfRetryable(error, status);
  return Number(data?.default_due_days ?? 15);
}

// Venta fiada: todo reintento conserva el mismo record_id como clave de idempotencia.
// Si la función segura no existe, se rechaza la operación; nunca se usa la firma antigua sin clave.
async function callFiadoSale(op, p) {
  const args = { p_client_id: p.client_id, p_items: p.items, p_due_date: p.due_date || null, p_note: p.note || null };
  return supabase.rpc("register_fiado_sale", {
    ...args,
    p_request_id: op.record_id,
    p_occurred_at: op.occurred_at,
  });
}

// ---------- copia local de los datos ----------
// fresh = true: hace falta una copia que empiece DESPUÉS de ahora (acaba de aplicarse un cambio).
// Si ya hay una descarga en marcha, se encadena otra: la que está en curso puede no incluirlo.
export async function pullAll({ fresh = false } = {}) {
  const c = current;
  if (!c || !c.engine.isOnline()) return false;
  if (c.pulling) {
    if (!fresh) return c.pulling;
    c.pullAgain ??= c.pulling.then(() => {
      c.pullAgain = null;
      return current === c ? pullAll() : false;
    });
    return c.pullAgain;
  }
  c.pulling = (async () => {
    try {
      if (!sessionIsOf(c.userId)) return false;
      // La copia se fecha al EMPEZAR: lo que se aplique mientras baja se sigue mostrando encima.
      const startedAt = new Date().toISOString();
      const [clients, products, entries, profileResult] = await Promise.all([
        fetchAllPages((from, to) => supabase.from("clients").select("*").order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("products").select("*").order("id").range(from, to)),
        fetchAllPages((from, to) => supabase.from("credit_entries").select("*").order("id").range(from, to)),
        supabase.from("profiles").select("*").eq("id", c.userId).maybeSingle(),
      ]);
      if (profileResult.error) {
        if (isNetworkError(profileResult.error)) c.engine.setOnline(false);
        return false;
      }
      const profile = profileResult.data;
      if (current !== c || !sessionIsOf(c.userId)) return false; // se cerró la sesión o cambió la cuenta durante la descarga
      await Promise.all([
        putMirror(c.userId, "clients", clients),
        putMirror(c.userId, "products", products),
        putMirror(c.userId, "credit_entries", entries),
        putMirror(c.userId, "profiles", profile ? [profile] : []),
      ]);
      c.mirrorAt = startedAt;
      await c.storage.setMeta("mirrorAt", c.mirrorAt);
      publish({ pulledAt: c.mirrorAt, ready: true });
      return true;
    } catch (error) {
      if (isNetworkError(error)) c.engine.setOnline(false);
      return false;
    } finally {
      c.pulling = null;
    }
  })();
  return c.pulling;
}

// Cambios que deben verse encima de la copia local: los pendientes y los que se enviaron después de la última copia.
function overlayOps(c) {
  return c.engine
    .getSnapshot()
    .ops.filter((o) => (["pending", "syncing", "conflict"].includes(o.status)) || (o.status === "applied" && c.mirrorAt && o.synced_at > c.mirrorAt))
    .sort((a, b) => a.seq - b.seq);
}

const isOpen = (o) => o.status !== "applied";

// Datos tal como se verían con todos los cambios pendientes aplicados. null si todavía no hay copia local.
export async function localData() {
  const c = current;
  if (!c) return null;
  const [clients, products, entries, profiles] = await Promise.all(TABLES.map((t) => getMirror(c.userId, t)));
  if (!clients) return null;
  return applyPending({ clients, products: products || [], entries: entries || [], profile: profiles?.[0] ?? null }, overlayOps(c));
}

async function getRow(table, id) {
  const data = await localData();
  if (!data) return null;
  const list = table === "clients" ? data.clients : table === "products" ? data.products : table === "profiles" ? [data.profile] : [];
  return list.find((r) => r && (table === "profiles" || r.id === id)) ?? null;
}

// ---------- lecturas: servidor si hay conexión; copia local si no ----------
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function readOrLocal(remote, local) {
  if (!IS_NATIVE) return remote();
  if (!current) {
    // Al abrir la app, la pantalla puede leer antes de que arranque la copia local. Con red da igual; sin red hay que
    // esperarla: si no, la pantalla se queda en error aunque el teléfono tenga los datos.
    try {
      return await remote();
    } catch (error) {
      const userId = isTransientError(error) && readStoredSession()?.user?.id;
      if (!userId) throw error;
      await startOffline(userId);
      if (!current) throw error;
    }
  }
  const c = current;
  const { engine } = c;

  // Primero se envía lo pendiente para no mostrar datos viejos
  if (engine.isOnline() && engine.hasUnsynced()) await Promise.race([engine.flush({ force: true }), sleep(3000)]);

  if (!engine.isOnline()) {
    const data = await localData();
    if (data) return local(data);
  }
  // Queda algo por enviar o por revisar: se muestra lo del servidor CON esos cambios encima.
  // Sin esto, un cobro pendiente desaparecía de la pantalla y se podía registrar otra vez.
  if (engine.isOnline() && overlayOps(c).some(isOpen)) {
    await pullAll();
    const data = await localData();
    if (data) return local(data);
  }

  try {
    const result = await remote();
    if (Date.now() - Date.parse(c.mirrorAt || 0) > 60_000) pullAll();
    return result;
  } catch (error) {
    if (!isTransientError(error)) throw error;
    if (isNetworkError(error)) engine.setOnline(false); // un 5xx no es falta de señal: se sigue en línea
    const data = await localData();
    if (!data) throw error;
    return local(data);
  }
}

// ---------- escrituras: siempre pasan por la cola ----------
export async function mutate(spec, legacy) {
  const c = current;
  if (!IS_NATIVE || !c) return legacy();
  const needsBefore = spec.type.endsWith(".update") || spec.type.endsWith(".archive");
  const before = needsBefore ? await getRow(spec.table, spec.record_id) : null;
  const result = await c.engine.submit({
    ...spec,
    before,
    base_version: before?.updated_at ?? null, // versión que se estaba viendo: sirve para detectar cambios de otro equipo
  });
  if (result.status === "conflict") {
    throw new Error("This record was changed on another device. Review it in Sync.");
  }
  return result;
}

// ---------- ciclo de vida ----------
async function probe() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_ANON_KEY }, signal: controller.signal });
    clearTimeout(timer);
    return true; // cualquier respuesta significa que hay conexión
  } catch {
    return false;
  }
}

async function tick() {
  const c = current;
  if (!c) return;
  if (!c.engine.isOnline()) {
    if (await probe()) c.engine.setOnline(true);
    return;
  }
  if (c.engine.hasUnsynced()) await c.engine.flush();
  // La copia se renueva aunque haya operaciones bloqueadas esperando a que alguien las revise.
  if (Date.now() - Date.parse(c.mirrorAt || 0) > PULL_EVERY_MS) pullAll();
}

// Sincronizar ahora (botón del panel de sincronización)
export async function syncNow() {
  const c = current;
  if (!c) return;
  if (await probe()) {
    c.engine.setOnline(true);
    await c.engine.flush({ force: true });
    await pullAll();
    queryClientInstance.invalidateQueries();
  } else {
    c.engine.setOnline(false);
  }
}

let starting = null; // { userId, generation, promise }
let lifecycleGeneration = 0;

// Detiene únicamente el motor activo. La invalidación de arranques pendientes se controla arriba.
function stopCurrentOffline() {
  if (!current) return;
  clearInterval(current.timer);
  current.cleanup();
  current = null;
  publish(EMPTY);
}

// Arranca la copia local y la sincronización. Un arranque antiguo nunca puede reactivar una cuenta ya cerrada.
export function startOffline(userId) {
  if (!IS_NATIVE || !userId || current?.userId === userId) return Promise.resolve();
  if (starting?.userId === userId) return starting.promise;

  const generation = ++lifecycleGeneration;
  const promise = doStart(userId, generation).finally(() => {
    if (starting?.promise === promise) starting = null;
  });
  starting = { userId, generation, promise };
  return promise;
}

async function doStart(userId, generation) {
  stopCurrentOffline();
  rpcMode = "unknown"; // la migración pudo aplicarse desde la última vez
  const isStale = () => generation !== lifecycleGeneration;

  let storage;
  try {
    storage = createIdbStorage(userId);
    await storage.list();
  } catch {
    if (!isStale()) publish({ ...EMPTY, storageUnavailable: true });
    return;
  }
  if (isStale()) return;

  const engine = createEngine({
    storage,
    remote: { apply: applyRemote },
    uuid: newId,
    userId,
    deviceId: deviceId(),
    isOnline: () => navigator.onLine !== false,
    // No se espera a la descarga: guardar con conexión tarda lo que tarda el envío.
    onApplied: async () => {
      if (current?.engine !== engine) return;
      pullAll({ fresh: true }).then((ok) => ok && queryClientInstance.invalidateQueries());
    },
  });
  const mirrorAt = await storage.getMeta("mirrorAt");
  if (isStale()) return;

  const onOnline = () => probe().then((ok) => ok && current?.engine === engine && engine.setOnline(true));
  const onOffline = () => {
    if (current?.engine === engine) engine.setOnline(false);
  };
  window.addEventListener("online", onOnline);
  window.addEventListener("offline", onOffline);

  let wasOnline = engine.isOnline();
  const unsubscribe = engine.subscribe(() => {
    if (current?.engine !== engine) return;
    publish({ ...engine.getSnapshot(), ready: true, pulledAt: current?.mirrorAt ?? mirrorAt });
    const back = !wasOnline && engine.isOnline();
    wasOnline = engine.isOnline();
    // Una pantalla que falló sin red no se queda en el error: al volver, se carga sola.
    if (back) queryClientInstance.invalidateQueries({ predicate: (query) => query.state.status === "error" });
  });
  current = {
    userId,
    engine,
    storage,
    mirrorAt,
    pulling: null,
    pullAgain: null,
    timer: setInterval(tick, TICK_MS),
    cleanup: () => {
      unsubscribe();
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    },
  };

  await engine.load();
  if (isStale() || current?.engine !== engine) return;

  publish({ ...engine.getSnapshot(), ready: Boolean(mirrorAt), pulledAt: mirrorAt });
  queryClientInstance.invalidateQueries();
  if (engine.isOnline()) {
    await engine.flush({ force: true });
    if (current?.engine === engine) pullAll();
  }
}

export function stopOffline() {
  lifecycleGeneration += 1;
  starting = null;
  stopCurrentOffline();
  if (!current) publish(EMPTY);
}

// Al cerrar sesión: se borra la copia de datos del dispositivo. Las operaciones sin resolver
// se conservan para esa misma cuenta, incluso si MobileShell ya detuvo el motor.
export async function wipeOnLogout(userId = current?.userId ?? starting?.userId) {
  if (!userId) return;
  const c = current?.userId === userId ? current : null;

  if (starting?.userId === userId) {
    lifecycleGeneration += 1;
    starting = null;
  }

  // Se mira el disco y no solo el motor: recién creado, el motor todavía no ha leído la cola y parecería vacía.
  let keepOps = c?.engine.hasUnresolved() ?? false;
  if (!keepOps) {
    try {
      const ops = await createIdbStorage(userId).list();
      keepOps = ops.some((op) => ["pending", "syncing", "conflict", "rejected"].includes(op.status));
    } catch {
      // Si no se puede inspeccionar la cola, se conservan sus registros por seguridad.
      keepOps = true;
    }
  }

  if (c) stopCurrentOffline();
  try {
    await wipeMirror(userId, { keepOps });
  } catch {
    /* se ignora */
  }
  try {
    localStorage.removeItem(`fiao:me:${userId}`);
  } catch {
    /* se ignora */
  }
}
