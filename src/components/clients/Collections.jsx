import { ReminderMessage } from "@/components/clients/Reminder";
import { cardStyle, muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, pendingFor } from "@/lib/credit";
import { useLastReminders } from "@/lib/useLastReminders";

// A quién recordarle y con qué mensaje: se elige a la persona y debajo sale lo que se le va a enviar.
// Solo al lado de la lista: en el teléfono repetía a los mismos deudores, y el recordatorio está en la cuenta de cada uno.
export default function Collections({ debtors, selected, onSelect }) {
  const { t } = useLanguage();
  const reminders = useLastReminders();
  return (
    <section data-tour="clients-collections" className="hidden min-w-0 rounded-[28px] p-5 sm:p-6 lg:block" style={cardStyle}>
      <h2 className="mb-4 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Remind by WhatsApp")}</h2>
      {!selected ? (
        <p className="text-sm" style={muted}>{t("Nobody owes you right now. 🎉")}</p>
      ) : (
        <>
          <div className="mb-4 space-y-2">
            {debtors.slice(0, 5).map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={selected.id === c.id}
                onClick={() => onSelect(c.id)}
                className="fiao-link min-h-14 w-full rounded-2xl px-4 py-2 text-left"
                style={{ backgroundColor: "var(--white)", border: `2px solid ${selected.id === c.id ? "#F9D103" : "var(--border-cream)"}` }}
              >
                <span className="flex items-center justify-between gap-3">
                  <span className="min-w-0 truncate text-sm font-semibold" style={{ color: "var(--text)" }}>{c.name}</span>
                  <span className="fiao-num whitespace-nowrap text-sm font-bold" style={{ color: "var(--text)" }}>{money(c.balance)}</span>
                </span>
                <span className="block text-xs" style={{ color: c.overdue > 0 ? "var(--bad-text)" : "var(--text-muted)" }}>{pendingFor(c, t)}</span>
                {reminders.label(c.id) && <span className="block text-xs" style={muted}>{reminders.label(c.id)}</span>}
              </button>
            ))}
          </div>
          <ReminderMessage key={selected.id} client={selected} />
        </>
      )}
    </section>
  );
}
