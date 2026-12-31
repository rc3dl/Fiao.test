import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, X } from "lucide-react";
import { computePlacement, parseRichText, isMobileWidth, DOCK_MAX_WIDTH } from "@/tour/tour";
import { answerFor, getHelpTexts } from "@/tour/helpTexts";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";

const PAD = 8; // espacio entre el elemento y el borde amarillo
const CARD_WIDTH = 380; // ancho de la tarjeta (el mismo flotando o pegada abajo)
const FIND_TIMEOUT = 900; // cuánto espera al elemento antes de responder en una tarjeta centrada (y lo sigue buscando)
const FALLBACK_GRACE = 300; // cuánto se espera al elemento principal antes de señalar el alternativo
const POLL_MS = 100;
const FOLLOW_MS = 400; // cada cuánto se revisa si el elemento se movió
const DIM = "rgba(14, 8, 5, 0.66)";

// ---------------------------------------------------------------- utilidades
function isVisible(el) {
  const r = el.getBoundingClientRect();
  if (r.width <= 0 || r.height <= 0) return false;
  const style = getComputedStyle(el);
  return style.visibility !== "hidden" && style.display !== "none";
}

// Busca el primer elemento VISIBLE con data-tour="id" (algunos existen dos veces: versión de escritorio y de celular).
function findTourElement(id) {
  if (!id) return null;
  for (const el of document.querySelectorAll(`[data-tour="${id}"]`)) if (isVisible(el)) return /** @type {HTMLElement} */ (el);
  return null;
}

// ¿El elemento queda fijo en pantalla aunque la página se desplace? (barra pegajosa, botón flotante, barra inferior)
function isPinned(node) {
  for (let el = node; el && el !== document.body; el = el.parentElement) {
    const position = getComputedStyle(el).position;
    if (position === "fixed" || position === "sticky") return true;
  }
  return false;
}

// Zona segura del sistema (barra de estado / de gestos) en px; vale 0 fuera de la app Android
function readInset(name) {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

const CSS = `
@keyframes fiaoTourIn { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@keyframes fiaoTourInTop { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
@keyframes fiaoTourFade { from { opacity: 0; } to { opacity: 1; } }
@keyframes fiaoTourRing { 0% { opacity: .75; transform: scale(1); } 100% { opacity: 0; transform: scale(1.06); } }
@keyframes fiaoTourSpin { to { transform: rotate(360deg); } }
.fiao-tour-card { animation: fiaoTourIn .24s ease-out both; }
.fiao-tour-card[data-side="top"] { animation-name: fiaoTourInTop; }
.fiao-tour-loader { animation: fiaoTourFade .2s ease .4s both; }
.fiao-tour-ring { animation: fiaoTourRing 1.8s ease-out 2 both; }
.fiao-tour-btn { transition: transform .12s ease, filter .12s ease, background-color .12s ease; cursor: pointer; font-family: inherit; }
.fiao-tour-btn:hover { filter: brightness(1.06); }
.fiao-tour-btn:active { transform: scale(.97); }
.fiao-tour-btn:focus-visible { outline: 3px solid #F9D103; outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) {
  .fiao-tour-card, .fiao-tour-loader, .fiao-tour-ring, .fiao-tour-btn { animation: none !important; transition: none !important; }
}
`;

const SEARCHING = { status: "searching", rect: null, radius: 16, fallback: null, pinned: false };

// ------------------------------------------------------------- el componente
// La respuesta a una duda: señala en la página de verdad dónde se hace. Al cerrarla, la página queda lista en ese punto.
/** @param {{ item: { id: string, target: string, part?: string, click?: string, fallback?: { target: string, first?: string }[], placement?: string }, language: string, onAnother: () => void, onClose: () => void }} props */
export default function TourOverlay({ item, language, onAnother, onClose }) {
  const reduced = usePrefersReducedMotion();
  const { t: translate } = useLanguage();
  const texts = getHelpTexts(language);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [view, setFound] = useState(SEARCHING);
  const [cardHeight, setCardHeight] = useState(260); // alto de la tarjeta (se mide); el ancho es fijo
  const cardRef = useRef(null);
  const primaryRef = useRef(null);
  const previousFocus = useRef(null);
  const another = useRef(onAnother);
  another.current = onAnother;

  const mobile = isMobileWidth(vp.w);
  const docked = vp.w < DOCK_MAX_WIDTH;

  // Tamaño de la ventana
  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // En celulares la tarjeta va pegada abajo: se da espacio extra al final de la página para poder subir cualquier elemento.
  useEffect(() => {
    if (!docked) return undefined;
    const previous = document.body.style.paddingBottom;
    document.body.style.paddingBottom = "60vh";
    return () => {
      document.body.style.paddingBottom = previous;
    };
  }, [docked]);

  // Buscar el elemento, llevarlo a la vista y seguirlo si la página cambia de tamaño
  useEffect(() => {
    setFound(SEARCHING);

    let cancelled = false;
    let timer = null;
    let frame = 0;
    let element = null;
    let usingFallback = null;
    let resizeObserver = null;
    let follow = null;
    let clicked = !item.click;
    let startedAt = performance.now();

    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };

    // Deja de seguir al elemento actual
    const detach = () => {
      cancelAnimationFrame(frame);
      clearInterval(follow);
      resizeObserver?.disconnect();
      resizeObserver = null;
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("scroll", scheduleMeasure, true);
    };

    // La página quitó o escondió el elemento (por ejemplo, mientras se recargan los datos): se vuelve a buscar
    const lose = () => {
      detach();
      clearTimeout(timer);
      element = null;
      usingFallback = null;
      startedAt = performance.now();
      setFound(SEARCHING);
      tick();
    };

    const measure = () => {
      if (cancelled || !element) return;
      if (!element.isConnected || !isVisible(element)) return lose();
      const r = element.getBoundingClientRect();
      const radius = Math.min(28, Math.max(10, (parseFloat(getComputedStyle(element).borderTopLeftRadius) || 8) + PAD * 0.6), (r.height + PAD * 2) / 2);
      const rect = { top: r.top - PAD, left: r.left - PAD, width: r.width + PAD * 2, height: r.height + PAD * 2 };
      setFound((prev) => {
        const same =
          prev.status === "found" && prev.fallback === usingFallback && prev.radius === radius && prev.rect &&
          Math.abs(prev.rect.top - rect.top) < 0.5 && Math.abs(prev.rect.left - rect.left) < 0.5 &&
          Math.abs(prev.rect.width - rect.width) < 0.5 && Math.abs(prev.rect.height - rect.height) < 0.5;
        return same ? prev : { status: "found", radius, fallback: usingFallback, rect, pinned: isPinned(element) };
      });
    };

    const reveal = (node) => {
      element = node;
      if (node instanceof HTMLDetailsElement) node.open = true; // un desplegable cerrado no responde nada
      node.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
      // (En celular, después se acomoda la página para que el elemento quede libre de la tarjeta: ver más abajo)
      measure();
      if (!element) return; // la página lo quitó justo ahora: ya se está buscando de nuevo
      resizeObserver = new ResizeObserver(scheduleMeasure);
      resizeObserver.observe(node);
      resizeObserver.observe(document.body);
      window.addEventListener("resize", scheduleMeasure);
      window.addEventListener("scroll", scheduleMeasure, true);
      follow = setInterval(measure, FOLLOW_MS); // por si la página mueve el elemento sin cambiar de tamaño
    };

    const tick = () => {
      if (cancelled) return;
      // Acción previa: por ejemplo, abrir la pestaña correcta
      if (!clicked) {
        const button = findTourElement(item.click);
        if (button) {
          button.click();
          clicked = true;
          timer = setTimeout(tick, 80);
          return;
        }
      }
      const elapsed = performance.now() - startedAt;
      const node = findTourElement(item.target);
      if (node && (clicked || elapsed > FALLBACK_GRACE)) return reveal((item.part && /** @type {HTMLElement | null} */ (node.querySelector(item.part))) || node);

      // El elemento no está (por ejemplo, todavía no hay un cliente elegido): se señala lo que hay que tocar primero
      const other = elapsed > FALLBACK_GRACE ? (item.fallback ?? []).find((option) => findTourElement(option.target)) : null;
      if (other) {
        usingFallback = other;
        return reveal(findTourElement(other.target));
      }
      if (elapsed > FIND_TIMEOUT) {
        // Se responde en una tarjeta centrada, pero se sigue vigilando por si el elemento aparece más tarde
        setFound((prev) => (prev.status === "missing" ? prev : { ...SEARCHING, status: "missing" }));
        timer = setTimeout(tick, 500);
        return;
      }
      timer = setTimeout(tick, POLL_MS);
    };
    tick();

    return () => {
      cancelled = true;
      clearTimeout(timer);
      detach();
    };
  }, [item, mobile]);

  // Medir el alto de la tarjeta para colocarla bien.
  // La tarjeta flotante y la pegada abajo tienen el MISMO ancho, así que su alto es el mismo
  // y la decisión no puede ir y volver sin parar entre una y otra.
  // Se mide en cada dibujo a propósito (el texto cambia con lo señalado y el idioma) y solo se guarda si cambió.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const h = el.getBoundingClientRect().height;
    if (Math.abs(h - cardHeight) > 1.5) setCardHeight(h);
  });

  // Celular: la tarjeta va pegada abajo (arriba solo si el elemento está fijo en la parte baja, como la barra inferior).
  // La página se desplaza para que el elemento quede siempre en la zona libre, sin quedar tapado por la tarjeta.
  useEffect(() => {
    if (!docked || view.status !== "found" || !view.rect || view.pinned) return;
    const header = document.querySelector("header");
    const headerBottom = header && ["sticky", "fixed"].includes(getComputedStyle(header).position) ? header.getBoundingClientRect().bottom : 0;
    const top = Math.max(readInset("--sat"), headerBottom) + 12;
    const bottom = vp.h - readInset("--sab") - cardHeight - 12 - 16; // 12 = margen de la tarjeta, 16 = un poco de aire
    const { top: t, height: h } = view.rect;
    if (t >= top && t + h <= bottom) return;
    const free = bottom - top;
    const delta = h <= free ? t - (top + (free - h) / 2) : t - top;
    if (Math.abs(delta) > 2) window.scrollBy(0, delta);
    // Solo importan la posición y el alto: con view.rect entero se repetiría en cada medida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docked, view.status, view.rect?.top, view.rect?.height, view.pinned, cardHeight, vp.h]);

  // Teclado: Escape vuelve a las dudas y Tab se queda dentro de la tarjeta
  useEffect(() => {
    const onKey = (e) => {
      if (document.querySelector("[role=alertdialog]")) return; // una actualización encima: el teclado es suyo
      if (e.key === "Escape") {
        e.preventDefault();
        another.current();
      } else if (e.key === "Tab" && cardRef.current) {
        const items = [...cardRef.current.querySelectorAll("button:not([disabled])")];
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        } else if (!cardRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey); // en window: ahí manda Esc el botón «volver» de Android
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Foco: al abrir va al botón principal; al cerrar vuelve a donde estaba
  useEffect(() => {
    previousFocus.current = document.activeElement;
    return () => previousFocus.current?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (view.status !== "searching") primaryRef.current?.focus({ preventScroll: true });
  }, [view.status]);

  // -------------------------------------------------------- qué se muestra
  const answer = answerFor({ texts, id: item.id, t: translate, found: view.fallback, native: IS_NATIVE });
  const placement = computePlacement({
    rect: view.status === "found" ? view.rect : null,
    tip: { w: CARD_WIDTH, h: cardHeight },
    vw: vp.w,
    vh: vp.h,
    prefer: item.placement ?? "bottom",
    insetTop: readInset("--sat"),
    insetBottom: readInset("--sab"),
    dockSide: view.status === "found" && view.pinned && view.rect.top + view.rect.height / 2 > vp.h / 2 ? "top" : "bottom",
  });
  const searching = view.status === "searching";

  // -------------------------------------------------------------- estilos
  /** @type {React.CSSProperties} */
  const cardBase = {
    background: "var(--white, #fff)",
    color: "var(--text, #2D2926)",
    border: "1px solid var(--border-cream, #F0E6C5)",
    borderRadius: 20,
    boxShadow: "0 24px 60px rgba(0,0,0,0.38), 0 2px 8px rgba(0,0,0,0.12)",
    pointerEvents: "auto",
    fontFamily: "inherit",
    boxSizing: "border-box",
  };
  /** @type {React.CSSProperties} */
  let cardStyle;
  if (placement.mode === "float") {
    cardStyle = { ...cardBase, position: "absolute", top: placement.top, left: placement.left, width: placement.width };
  } else if (placement.mode === "dock") {
    cardStyle = {
      ...cardBase, position: "absolute", left: 12, right: 12, margin: "0 auto", width: `min(${CARD_WIDTH}px, calc(100vw - 24px))`,
      ...(placement.side === "top" ? { top: "calc(12px + var(--sat, 0px))" } : { bottom: "calc(12px + var(--sab, 0px))" }),
      maxHeight: "calc(100vh - 24px - var(--sat, 0px) - var(--sab, 0px))", overflowY: "auto",
    };
  } else {
    cardStyle = { ...cardBase, width: "min(460px, calc(100vw - 32px))", maxHeight: "calc(100vh - 32px)", overflowY: "auto" };
  }

  const arrow = placement.mode === "float" ? placement.arrow : null;
  /** @type {React.CSSProperties | null} */
  const arrowStyle = arrow ? {
    position: "absolute",
    width: 14,
    height: 14,
    background: "var(--white, #fff)",
    transform: "rotate(45deg)",
    borderStyle: "solid",
    borderColor: "var(--border-cream, #F0E6C5)",
    // Solo se ven los dos bordes que miran hacia afuera (orden: arriba, derecha, abajo, izquierda)
    ...(arrow.edge === "top" && { top: -8, left: arrow.offset - 7, borderWidth: "1px 0 0 1px" }),
    ...(arrow.edge === "bottom" && { bottom: -8, left: arrow.offset - 7, borderWidth: "0 1px 1px 0" }),
    ...(arrow.edge === "left" && { left: -8, top: arrow.offset - 7, borderWidth: "0 0 1px 1px" }),
    ...(arrow.edge === "right" && { right: -8, top: arrow.offset - 7, borderWidth: "1px 1px 0 0" }),
  } : null;

  const btn = { border: "none", borderRadius: 999, minHeight: 44, padding: "0 22px", fontSize: 14, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 6 };
  const ease = "cubic-bezier(.4,0,.2,1)";
  const t = reduced ? "none" : `top .34s ${ease}, left .34s ${ease}, width .34s ${ease}, height .34s ${ease}, border-radius .34s ${ease}`;

  const card = (
    <div
      ref={cardRef}
      className="fiao-tour-card"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fiao-tour-title"
      aria-describedby="fiao-tour-body"
      data-tour-card=""
      data-mode={placement.mode}
      data-side={placement.side}
      style={cardStyle}
    >
      {arrowStyle && <span style={arrowStyle} />}

      <div style={{ padding: "16px 20px 18px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
          <h2 id="fiao-tour-title" style={{ margin: "8px 0 0", flex: 1, minWidth: 0, fontSize: 19, lineHeight: 1.3, fontWeight: 700, fontFamily: "var(--font-heading)", color: "var(--text, #2D2926)" }}>
            {texts.items[item.id].q}
          </h2>
          <button type="button" onClick={onClose} aria-label={texts.close} className="fiao-tour-btn"
            style={{ margin: "0 -10px 0 0", background: "transparent", border: "none", color: "var(--text-muted, #6B6357)", width: 44, height: 44, flexShrink: 0, borderRadius: 999, display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div id="fiao-tour-body" style={{ marginTop: 6, fontSize: 15, lineHeight: 1.6, color: "var(--text, #2D2926)" }}>
          {parseRichText(answer).map((parts, i) => (
            <p key={i} style={{ margin: i === 0 ? 0 : "8px 0 0" }}>
              {parts.map((part, j) => (part.bold ? <strong key={j} style={{ fontWeight: 700 }}>{part.text}</strong> : <React.Fragment key={j}>{part.text}</React.Fragment>))}
            </p>
          ))}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 14 }}>
          <button type="button" onClick={onAnother} className="fiao-tour-btn" style={{ ...btn, background: "transparent", color: "var(--text, #2D2926)", padding: "0 12px 0 4px" }}>
            <ArrowLeft size={16} aria-hidden="true" /> {texts.another}
          </button>
          <button ref={primaryRef} type="button" onClick={onClose} className="fiao-tour-btn" data-tour-primary="" style={{ ...btn, background: "#F9D103", color: "#2D2926" }}>
            {texts.gotIt}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(
    <div data-tour-overlay="" data-help-answer={item.id} data-status={view.status} style={{ position: "fixed", inset: 0, zIndex: 65, overflow: "hidden" }}>
      <style>{CSS}</style>

      {/* Capa que bloquea los clics sobre la página mientras se lee la respuesta */}
      <div style={{ position: "absolute", inset: 0, background: view.status === "found" ? "transparent" : DIM }} onClick={(e) => e.stopPropagation()} />

      {/* Zona resaltada */}
      {view.status === "found" && view.rect && (
        <>
          <div
            data-tour-spot=""
            style={{
              position: "absolute",
              top: view.rect.top,
              left: view.rect.left,
              width: view.rect.width,
              height: view.rect.height,
              borderRadius: view.radius,
              boxShadow: `0 0 0 3px #F9D103, 0 0 26px 4px rgba(249, 209, 3, 0.5), 0 0 0 100vmax ${DIM}`, // la primera queda encima
              transition: t,
              pointerEvents: "none",
            }}
          />
          <div
            className="fiao-tour-ring"
            style={{ position: "absolute", top: view.rect.top, left: view.rect.left, width: view.rect.width, height: view.rect.height, borderRadius: view.radius, border: "2px solid #F9D103", pointerEvents: "none" }}
          />
        </>
      )}

      {/* Buscando el elemento (por ejemplo, mientras carga la página) */}
      {searching && (
        <div className="fiao-tour-loader" style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ ...cardBase, borderRadius: 999, padding: "10px 18px", display: "inline-flex", alignItems: "center", gap: 10, fontSize: 13, fontWeight: 600, color: "var(--text-muted, #6B6357)" }}>
            <span style={{ width: 16, height: 16, borderRadius: 999, border: "2px solid var(--border-cream, #F0E6C5)", borderTopColor: "#B91C1C", animation: reduced ? "none" : "fiaoTourSpin .8s linear infinite" }} />
            {texts.loading}
          </div>
        </div>
      )}

      {/* La tarjeta */}
      {!searching &&
        (placement.mode === "center" ? (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, pointerEvents: "none" }}>{card}</div>
        ) : (
          card
        ))}

    </div>,
    document.body
  );
}
