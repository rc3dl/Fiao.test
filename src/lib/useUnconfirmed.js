import { hasUnconfirmed } from "@/offline/overlay";
import { useSyncState } from "@/offline/useSyncState";

// Mientras un cliente tenga cambios sin confirmar, no se le manda el detalle de su cuenta: podría no ser la definitiva.
export function useUnconfirmed(clientId) {
  const { ops } = useSyncState();
  return hasUnconfirmed(ops, clientId);
}
