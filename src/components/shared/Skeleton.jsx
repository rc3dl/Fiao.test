import { useLanguage } from "@/contexts/LanguageContext";

// Lo que se ve mientras llegan los datos: la forma de lo que va a salir, sin cifras inventadas.
/** @param {{ rows?: number, loading?: string }} props */
export function RowsSkeleton({ rows = 5, loading = "Loading..." }) {
  const { t } = useLanguage();
  return (
    <div role="status" className="ruled">
      <span className="sr-only">{t(loading)}</span>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} aria-hidden="true" className="flex items-center justify-between gap-6 py-4">
          <span className="skel h-4" style={{ width: `${42 - (i % 3) * 8}%` }} />
          <span className="skel h-4 w-20" />
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div>
      <div aria-hidden="true" className="mb-8 space-y-3">
        <span className="skel block h-8 w-56 max-w-full" />
        <span className="skel block h-4 w-80 max-w-full" />
      </div>
      <RowsSkeleton />
    </div>
  );
}
