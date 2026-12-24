// Encabezado de cada pantalla interna: título, una línea de contexto y, a la derecha, su acción principal.
/** @param {{ title: import("react").ReactNode, children?: import("react").ReactNode, action?: import("react").ReactNode }} props */
export default function PageHeader({ title, children = null, action = null }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="break-words font-heading text-[1.75rem] font-bold leading-tight tracking-tight" style={{ color: "var(--text)" }}>{title}</h1>
        {children && <p className="mt-1.5 text-[0.9375rem] leading-relaxed" style={{ color: "var(--text-muted)" }}>{children}</p>}
      </div>
      {action}
    </div>
  );
}
