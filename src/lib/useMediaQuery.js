import { useSyncExternalStore } from "react";

// ¿Se cumple esta regla de CSS ahora mismo? Se actualiza al girar el teléfono o cambiar el tamaño de la ventana.
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", onChange);
      return () => media.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches
  );
}
