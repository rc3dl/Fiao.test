import QueryNotice from "@/components/shared/QueryNotice";
import { RowsSkeleton } from "@/components/shared/Skeleton";

// Estados comunes de una pantalla que lee datos: cargando, error con reintento y contenido.
// Si nunca se pudo leer NO se dibuja el contenido: una lista vacía parecería que no hay clientes.
/** @param {{ query: any, loading: string, failed: string, children: import("react").ReactNode }} props */
export default function QueryState({ query, loading, failed, children }) {
  if (query.isPending) return <RowsSkeleton loading={loading} />;
  return (
    <>
      <QueryNotice query={query} failed={failed} />
      {query.data !== undefined && children}
    </>
  );
}
