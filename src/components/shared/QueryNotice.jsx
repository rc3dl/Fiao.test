import { useLanguage } from "@/contexts/LanguageContext";

// Aviso de que una lectura falló, con "Intentar de nuevo". No muestra nada si todo va bien.
//   sin datos -> error (failed + motivo)   |   con datos anteriores -> "no se pudo actualizar", con la hora
/** @param {{ query: any, failed: string, className?: string }} props */
export default function QueryNotice({ query, failed, className = "mb-6" }) {
  const { t, locale } = useLanguage();
  const { data, isError, error, isFetching, refetch, dataUpdatedAt } = query;
  if (!isError) return null;
  const stale = data !== undefined;
  const tone = stale ? "warn" : "bad";
  const time = new Date(dataUpdatedAt).toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
  return (
    <div role="alert" className={`flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 ${className}`} style={{ backgroundColor: `var(--${tone}-bg)` }}>
      <p className="min-w-0 text-sm font-semibold" style={{ color: `var(--${tone}-text)` }}>
        {stale ? t("We could not refresh the data. This is what was loaded at {time}.", { time }) : `${t(failed)} ${t(error.message)}`}
      </p>
      <button type="button" onClick={() => refetch()} disabled={isFetching} className="btn btn-plain">
        {t("Try again")}
      </button>
    </div>
  );
}
