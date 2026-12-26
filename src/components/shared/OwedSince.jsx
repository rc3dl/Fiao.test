import { alsoDueToday, pendingFor } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { muted } from "@/components/shared/styles";

// Desde cuándo debe un cliente: en rojo solo lo vencido. Lo que vence hoy va debajo, en su renglón y sin rojo.
export default function OwedSince({ client, short = false, className = "" }) {
  const { t } = useLanguage();
  const today = alsoDueToday(client, t);
  return (
    <>
      <span className={`block text-xs ${className}`} style={client.overdue > 0 ? { color: "var(--bad-text)" } : muted}>{pendingFor(client, t, short)}</span>
      {today && <span className={`block text-xs ${className}`} style={muted}>{today}</span>}
    </>
  );
}
