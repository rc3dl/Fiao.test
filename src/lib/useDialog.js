import { useEffect, useRef } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Ventanas abiertas, de abajo arriba. Solo la de encima atiende el teclado.
const stack = [];

// Comportamiento de una ventana modal: el foco entra, no se escapa con Tab y vuelve a su sitio al cerrar;
// Esc la cierra y la página de detrás no se desplaza. Devuelve la ref del contenedor (con tabIndex={-1}).
/** @param {{ open?: boolean, onClose: () => void }} options */
export function useDialog({ open = true, onClose }) {
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  const close = useRef(onClose);
  close.current = onClose;

  // Se anota durante el primer dibujo: después, un campo con autoFocus ya se habría llevado el foco.
  const trigger = useRef(/** @type {Element | null} */ (null));
  const wasOpen = useRef(false);
  if (open && !wasOpen.current) trigger.current = document.activeElement;
  wasOpen.current = open;

  useEffect(() => {
    if (!open) return undefined;
    const node = box.current;
    const token = {};
    stack.push(token);
    if (node && !node.contains(document.activeElement)) node.focus({ preventScroll: true });

    const onKey = (event) => {
      if (stack.at(-1) !== token) return;
      if (event.key === "Escape") {
        close.current();
        return;
      }
      if (event.key !== "Tab" || !node) return;
      /** @type {HTMLElement[]} */
      const items = Array.from(node.querySelectorAll(FOCUSABLE));
      const visible = items.filter((el) => el.getClientRects().length > 0);
      if (visible.length === 0) return event.preventDefault();
      const first = visible[0];
      const last = visible[visible.length - 1];
      const active = document.activeElement;
      if (!node.contains(active) || (event.shiftKey ? active === first || active === node : active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKey);
      stack.splice(stack.indexOf(token), 1);
      document.body.style.overflow = overflow;
      const back = trigger.current;
      if (back instanceof HTMLElement && back.isConnected) back.focus({ preventScroll: true });
    };
  }, [open]);

  return box;
}
