// Botón de filtro o pestaña que se queda marcado. onPage: va directo sobre el fondo de la página, que en el
// tema claro es rojo; ahí el marcado es amarillo (como en el menú) para que no se pierda.
/** @param {{ active: boolean, onClick: () => void, children: import("react").ReactNode, idle?: string, onPage?: boolean, count?: number, [prop: string]: any }} props */
export default function Chip({ active, onClick, children, idle = "var(--white)", onPage = false, count = undefined, ...props }) {
  const [fill, ink] = onPage ? ["#F9D103", "var(--on-yellow)"] : ["#B91C1C", "#FFFFFF"];
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="min-h-11 px-4 rounded-full text-sm font-semibold transition"
      style={{ backgroundColor: active ? fill : idle, color: active ? ink : "var(--text)", border: `1px solid ${active ? fill : "var(--border-cream)"}` }} {...props}>
      {children}
      {count !== undefined && <span className="ml-1.5 font-normal">{count}</span>}
    </button>
  );
}
