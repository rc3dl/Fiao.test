import React, { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { askReminder, canAskReminder, syncReminder } from "@/native/notifications";
import { countAlerts } from "@/lib/alerts";

// Al final de la campana: ofrece el recordatorio de las 9:00. Aquí se ve para qué sirve, y solo entonces Android pide el permiso.
// Desaparece cuando ya se respondió, sea que sí o que no.
export default function ReminderOffer({ alerts }) {
  const { t, language } = useLanguage();
  const [offer, setOffer] = useState(false);
  useEffect(() => {
    canAskReminder().then(setOffer).catch(() => {});
  }, []);
  if (!offer) return null;

  const accept = async () => {
    setOffer(false);
    if (await askReminder()) syncReminder({ ...countAlerts(alerts), language });
  };
  return (
    <button type="button" onClick={accept} className="w-full min-h-12 px-4 py-3 flex items-center gap-3 text-left text-sm font-semibold" style={{ color: "var(--accent-text)" }}>
      <BellRing className="w-5 h-5 flex-shrink-0" aria-hidden="true" />
      {t("Remind me on this phone at 9 in the morning")}
    </button>
  );
}
