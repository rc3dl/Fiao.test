import { useEffect } from "react";

const SHEET = '.fiao-sheet, .fixed.inset-0 > [role="dialog"]';
const LOCKED = '[data-busy], [data-update-mandatory]'; // guardando, o actualización obligatoria: no se puede cerrar
const CURVE = "cubic-bezier(0.32, 0.72, 0, 1)";

// ¿Debe cerrarse al soltar? Por distancia o por un gesto rápido hacia abajo. Si el dedo ya volvía hacia arriba, no.
/** @param {{ distance: number, velocity: number, height: number }} release velocity en px/ms */
export const shouldClose = ({ distance, velocity, height }) =>
  distance > 0 && velocity > -0.1 && (distance > height * 0.4 || (velocity > 0.4 && distance > 24));

const offsetOf = (sheet) => new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
const atTop = (from, sheet) => {
  for (let el = from; el; el = el.parentElement) {
    if (el.scrollTop > 0) return false;
    if (el === sheet) return true;
  }
  return false;
};

// Las hojas inferiores se arrastran con el dedo y se cierran al soltarlas abajo. Un solo sitio para todas:
// cerrar es mandar Esc, así cada hoja decide como siempre (cancelar, "Más tarde", no cerrar mientras guarda).
export function useSheetDrag() {
  useEffect(() => {
    let drag = null;
    const closing = new WeakMap();

    const place = (sheet, y, ms = 0) => {
      const back = sheet.parentElement;
      sheet.style.animation = "none"; // la animación de entrada mandaría sobre el dedo
      sheet.style.transition = ms ? `transform ${ms}ms ${CURVE}` : "none";
      sheet.style.transform = y ? `translateY(${y}px)` : "";
      back.style.transition = ms ? `background-color ${ms}ms ${CURVE}` : "none";
      back.style.backgroundColor = `rgba(0, 0, 0, ${0.5 * (1 - Math.min(1, Math.max(0, y) / sheet.offsetHeight))})`;
    };

    const onStart = (e) => {
      if (drag) return onCancel(); // un segundo dedo
      const sheet = e.target.closest?.(SHEET);
      if (!sheet || e.touches.length > 1 || e.target.closest("input, textarea, select, [data-tour-overlay]")) return;
      const base = offsetOf(sheet); // puede estar todavía moviéndose: se atrapa donde va
      clearTimeout(closing.get(sheet));
      const touch = e.touches[0];
      drag = { sheet, base, x: touch.clientX, y: touch.clientY, on: false, trail: [{ t: e.timeStamp, y: touch.clientY }], locked: Boolean(sheet.closest(LOCKED)) };
      if (closing.delete(sheet)) { drag.on = true; place(sheet, base); }
      document.addEventListener("touchmove", onMove, { passive: false });
    };

    const onMove = (e) => {
      if (!drag) return;
      const { clientX, clientY } = e.touches[0];
      const dy = clientY - drag.y;
      if (!drag.on) {
        // El primer movimiento decide: hacia abajo y sin nada que subir es arrastre; lo demás es desplazar el contenido.
        if (dy <= Math.abs(clientX - drag.x) || !atTop(e.target, drag.sheet)) return stop();
        drag.on = true;
      }
      if (e.cancelable) e.preventDefault();
      const y = drag.base + dy;
      drag.at = y < 0 ? 0 : drag.locked ? y * 0.15 : y;
      drag.trail = [...drag.trail.filter((p) => e.timeStamp - p.t < 100), { t: e.timeStamp, y: clientY }];
      place(drag.sheet, drag.at);
    };

    const stop = () => {
      document.removeEventListener("touchmove", onMove);
      drag = null;
    };

    const onEnd = (e) => {
      if (!drag) return;
      const { sheet, on, locked, trail, at = drag.base } = drag;
      stop();
      if (!on) return;
      const first = trail[0];
      const last = trail.at(-1);
      // Si el dedo se quedó quieto antes de soltar, no hay impulso.
      const velocity = first && last.t > first.t && e.timeStamp - last.t < 80 ? (last.y - first.y) / (last.t - first.t) : 0;
      const height = sheet.offsetHeight;
      if (locked || !shouldClose({ distance: at, velocity, height })) return place(sheet, 0, 260);
      const ms = Math.round(Math.min(280, Math.max(140, (height - at) / Math.max(velocity, 0.1))));
      place(sheet, height, ms);
      closing.set(sheet, setTimeout(() => {
        closing.delete(sheet);
        if (!sheet.isConnected) return; // ya se cerró con "volver"
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        setTimeout(() => sheet.isConnected && place(sheet, 0, 260), 60); // no quiso cerrarse: vuelve a su sitio
      }, ms));
    };

    const onCancel = () => {
      if (drag?.on) place(drag.sheet, 0, 260);
      stop();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchend", onEnd);
    document.addEventListener("touchcancel", onCancel);
    return () => {
      stop();
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchend", onEnd);
      document.removeEventListener("touchcancel", onCancel);
    };
  }, []);
}
