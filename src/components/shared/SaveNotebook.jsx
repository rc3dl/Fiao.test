import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { BookDown } from "lucide-react";
import { fetchNotebook } from "@/api/notebookApi";
import Note from "@/components/shared/Note";
import Switch from "@/components/shared/Switch";
import { cardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { money } from "@/lib/credit";
import { notebookFileName, notebookSheets } from "@/lib/notebook";
import { exportNotebook } from "@/lib/reportExport";
import { shareFile } from "@/native/bridge";
import { IS_NATIVE } from "@/native/useIsNative";

// La libreta entera en un Excel. Lee los datos al pulsar, no los que ya estaban en pantalla.
// En Android sale por el menú "Compartir", así que los teléfonos de los clientes van solo si la persona lo pide.
export default function SaveNotebook({ className = "" }) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [phones, setPhones] = useState(!IS_NATIVE);
  const save = useMutation({
    mutationFn: async () => {
      const { sheets, total, today } = notebookSheets({ ...(await fetchNotebook()), store: user?.store_name, language, t, phones });
      const name = notebookFileName(language, today);
      await exportNotebook(sheets, name, IS_NATIVE ? shareFile : undefined).catch((error) => {
        console.error("Notebook export failed:", error);
        throw new Error("Could not create the file. Try again.");
      });
      return total;
    },
  });
  const note = save.isError
    ? { type: "error", text: save.error.message }
    : save.isSuccess ? { type: "ok", text: IS_NATIVE ? "Choose where to keep it. The debts in the file add up to {amount}." : "Notebook downloaded. The debts in the file add up to {amount}.", vars: { amount: money(save.data) } } : null;

  return (
    <section className={`min-w-0 rounded-[28px] p-5 sm:p-7 ${className}`} style={cardStyle}>
      <h2 className="mb-1 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Save my notebook")}</h2>
      <p className="max-w-prose text-sm" style={{ color: "var(--text)" }}>{t("An Excel file with your customers, what each one owes, every credit and payment, and your products.")}</p>
      <p className="mt-2 max-w-prose text-sm" style={muted}>{t("It contains names and debts: keep it where only you can see it. It's for reading and keeping, not for loading the account again. If another phone has unsent changes, sync it first: they won't be in the file.")}</p>
      <div className="mt-4 flex max-w-prose items-center justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--border-cream)" }}>
        <p className="min-w-0 text-sm">
          <span className="block font-semibold" style={{ color: "var(--text)" }}>{t("Include phone numbers")}</span>
          <span style={muted}>{phones ? t("Whoever gets the file will see your customers' numbers.") : t("The numbers saved for each customer stay out. Any number you typed in a name or a description still shows.")}</span>
        </p>
        <Switch checked={phones} onChange={(value) => { save.reset(); setPhones(value); }} label={t("Include phone numbers")} disabled={save.isPending} />
      </div>
      <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-bold disabled:opacity-60" style={yellowButton}>
        <BookDown className="h-4 w-4" aria-hidden="true" /> {save.isPending ? t("Preparing...") : IS_NATIVE ? t("Save or share my notebook") : t("Download my notebook")}
      </button>
      <Note note={note} />
    </section>
  );
}
