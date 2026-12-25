// Todo lo que lleva "Guardar mi libreta", leído en el momento. Si una parte falla, falla todo.
import { fetchLedger } from "@/api/creditApi";
import { fetchProducts } from "@/api/productsApi";
import { currentUser } from "@/api/session";
import { INCOMPLETE } from "@/lib/notebook";
import { getSyncSnapshot, pullAll } from "@/offline";
import { IS_NATIVE } from "@/native/useIsNative";

export async function fetchNotebook() {
  const { id } = await currentUser();
  const fresh = IS_NATIVE && (await pullAll({ fresh: true }));
  const [ledger, products] = await Promise.all([fetchLedger(), fetchProducts()]);
  if ((await currentUser()).id !== id) throw new Error(INCOMPLETE); // se cambió de cuenta a mitad de la lectura
  return { clients: ledger.clients, archived: ledger.archived, entries: ledger.entries, products, sync: IS_NATIVE ? syncState(fresh) : null };
}

// En Android los datos pueden venir de la copia del teléfono, con sus cambios encima: el archivo tiene que decirlo.
export function syncState(fresh) {
  const { ops, pulledAt } = getSyncSnapshot();
  const count = (...statuses) => ops.filter((o) => statuses.includes(o.status) && !["reminder.log", "profile.update"].includes(o.type)).length;
  return { readAt: fresh ? null : pulledAt, unsent: count("pending", "syncing", "conflict"), rejected: count("rejected") };
}
