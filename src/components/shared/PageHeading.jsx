// Título de las pantallas internas, sobre el fondo de la página. children: la acción principal, a la derecha.
/** @param {{ title: string, lead?: string, children?: import("react").ReactNode }} props */
export default function PageHeading({ title, lead = "", children = null }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 sm:flex-row sm:items-end">
      <div className="min-w-0 text-white">
        <h1 className="font-bold text-3xl leading-tight tracking-tight sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 max-w-3xl text-pretty">{lead}</p>}
      </div>
      {children}
    </div>
  );
}
