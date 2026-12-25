import { useMutation } from "@tanstack/react-query";
import { BookDown } from "lucide-react";
import { fetchNotebook } from "@/api/notebookApi";
import Note from "@/components/shared/Note";
import { cardStyle, muted, yellowButton } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { money } from "@/lib/credit";
import { notebookSheets } from "@/lib/notebook";
import { exportNotebook } from "@/lib/reportExport";

// La libreta entera en un Excel. Lee los datos al pulsar, no los que ya estaban en pantalla.
export default function SaveNotebook({ className = "" }) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const save = useMutation({
    mutationFn: async () => {
      const { sheets, total, today } = notebookSheets({ ...(await fetchNotebook()), store: user?.store_name, language, t });
      exportNotebook(sheets, `fiao-libreta-${today}.xlsx`);
      return total;
    },
  });
  const note = save.isError
    ? { type: "error", text: save.error.message }
    : save.isSuccess ? { type: "ok", text: "Notebook downloaded. The debts in the file add up to {amount}.", vars: { amount: money(save.data) } } : null;

  return (
    <section className={`min-w-0 rounded-[28px] p-5 sm:p-7 ${className}`} style={cardStyle}>
      <h2 className="mb-1 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Save my notebook")}</h2>
      <p className="max-w-prose text-sm" style={{ color: "var(--text)" }}>{t("An Excel file with your customers, what each one owes, every fiado and payment, and your products.")}</p>
      <p className="mt-2 max-w-prose text-sm" style={muted}>{t("It contains names, phone numbers and debts: keep it where only you can see it. It's for reading and keeping, not for loading the account again. If a phone has unsent changes, sync it first: they aren't in the file.")}</p>
      <button type="button" onClick={() => save.mutate()} disabled={save.isPending} className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-bold disabled:opacity-60" style={yellowButton}>
        <BookDown className="h-4 w-4" aria-hidden="true" /> {save.isPending ? t("Preparing...") : t("Download my notebook")}
      </button>
      <Note note={note} />
    </section>
  );
}
