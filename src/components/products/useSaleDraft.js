import { useState } from "react";
import { createRequestKey } from "@/lib/requestKey";

const EMPTY = { cart: {}, due: "", note: "" };

// Venta a medio hacer. Vive en la página de Productos para que cambiar de pestaña no vacíe el carrito
// ni cambie la clave que evita registrar dos veces la misma venta.
export function useSaleDraft() {
  const [draft, setDraft] = useState(EMPTY);
  const [requestKey] = useState(() => createRequestKey());
  return {
    ...draft,
    requestKey,
    update: (changes) => setDraft((current) => ({ ...current, ...changes })),
    setQty: (id, value) => setDraft((current) => ({ ...current, cart: { ...current.cart, [id]: value } })),
    reset: () => {
      requestKey.clear();
      setDraft(EMPTY);
    },
  };
}
