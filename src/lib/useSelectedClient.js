import { useState } from "react";

// Cliente elegido en un formulario. No se elige a nadie por adelantado: una deuda anotada a la persona equivocada
// no se puede borrar. Una vez elegido se queda FIJO aunque la lista se refresque.
export function useSelectedClient(clients) {
  const [clientId, select] = useState("");
  const client = clients.find((c) => c.id === clientId) ?? null;
  return { client, clientId, select, missing: Boolean(clientId) && !client };
}
