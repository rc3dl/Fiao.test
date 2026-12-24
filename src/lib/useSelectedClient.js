import { useEffect, useState } from "react";

// Cliente elegido en un formulario. Se empieza por el primero de la lista y se queda FIJO:
// si la lista se refresca y aparece otro antes, el importe ya escrito no debe cambiar de persona.
// preferred: cliente que venía en el enlace; si ya no está en la lista, se ignora.
export function useSelectedClient(clients, preferred = "") {
  const [id, setId] = useState("");
  const first = (clients.find((c) => c.id === preferred) ?? clients[0])?.id ?? "";
  useEffect(() => {
    if (!id && first) setId(first);
  }, [id, first]);
  const clientId = id || first;
  const client = clients.find((c) => c.id === clientId) ?? null;
  return { client, clientId, select: setId, missing: Boolean(clientId) && !client };
}
