import { useQuery } from "@tanstack/react-query";
import { fetchLastReminders } from "@/api/clientsApi";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { reminderLabel } from "@/lib/credit";
import { useSyncState } from "@/offline/useSyncState";

// A quién ya se le abrió el recordatorio. Va aparte de las cuentas: si falla, las cuentas se ven igual.
//   label(id) = "Abriste WhatsApp hace 3 días", o "" si no consta en los últimos 30 días
//   unknown   = no se pudo leer, así que un "" no quiere decir que no se le haya recordado
export function useLastReminders() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { ops } = useSyncState(); // en Android, los que este teléfono todavía no ha enviado
  const query = useQuery({ queryKey: ["reminders", user?.id], queryFn: fetchLastReminders, enabled: Boolean(user) });

  const last = { ...query.data };
  for (const op of ops) {
    if (op.type !== "reminder.log" || op.status === "rejected") continue;
    const id = op.payload.client_id;
    if (!last[id] || Date.parse(op.occurred_at) > Date.parse(last[id])) last[id] = op.occurred_at;
  }
  return { label: (clientId) => reminderLabel(last[clientId], t), unknown: query.isError };
}
