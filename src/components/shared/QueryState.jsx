import { useLanguage } from "@/contexts/LanguageContext";
import QueryNotice from "@/components/shared/QueryNotice";

// Estados comunes de una pantalla que lee datos: cargando, error con reintento y contenido.
// Si nunca se pudo leer NO se dibuja el contenido: una lista vacía parecería que no hay clientes.
// onRed: el texto de carga va sobre el fondo rojo de la página y no dentro de una tarjeta.
/** @param {{ query: any, loading: string, failed: string, onRed?: boolean, children: import("react").ReactNode }} props */
export default function QueryState({ query, loading, failed, onRed = false, children }) {
  const { t } = useLanguage();
  if (query.isPending) {
    return (
      <p role="status" className="py-12 text-center text-sm" style={{ color: onRed ? "#FFFFFF" : "var(--text-muted)" }}>
        {t(loading)}
      </p>
    );
  }
  return (
    <>
      <QueryNotice query={query} failed={failed} />
      {query.data !== undefined && children}
    </>
  );
}
