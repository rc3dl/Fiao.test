// Botón de filtro o pestaña que se queda marcado.
/** @param {{ active: boolean, onClick: () => void, children: import("react").ReactNode, [prop: string]: any }} props */
export default function Chip({ active, onClick, children, ...props }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className="btn whitespace-nowrap"
      style={active
        ? { backgroundColor: "var(--text)", color: "var(--page-bg)" }
        : { backgroundColor: "var(--white)", color: "var(--text)", borderColor: "var(--field-border)" }} {...props}>
      {children}
    </button>
  );
}
