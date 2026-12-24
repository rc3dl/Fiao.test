import { useLanguage } from "@/contexts/LanguageContext";

const TONES = { Paid: "ok", "On Time": "ok", Pending: "warn", Overdue: "bad" };

// Estado de un cliente o de un fiado. El texto lo dice todo: el color solo acompaña.
export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const tone = TONES[status] || "warn";
  return (
    <span
      className="px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0"
      style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}
    >
      {t(status)}
    </span>
  );
}
