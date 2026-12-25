// Todo lo que lleva "Guardar mi libreta", leído en el momento. Si una parte falla, falla todo.
import { fetchLedger } from "@/api/creditApi";
import { fetchProducts } from "@/api/productsApi";
import { currentUser } from "@/api/session";
import { INCOMPLETE } from "@/lib/notebook";

export async function fetchNotebook() {
  const { id } = await currentUser();
  const [ledger, products] = await Promise.all([fetchLedger(), fetchProducts()]);
  if ((await currentUser()).id !== id) throw new Error(INCOMPLETE); // se cambió de cuenta a mitad de la lectura
  return { clients: ledger.clients, archived: ledger.archived, entries: ledger.entries, products };
}
