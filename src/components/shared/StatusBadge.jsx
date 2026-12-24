import { useLanguage } from "@/contexts/LanguageContext";

const TONES = { Paid: "ok", "On Time": "ok", Pending: "warn", Overdue: "bad" };

// Estado de un cliente o de un fiado. El texto lo dice todo: el color solo acompaña.
export default function StatusBadge({ status }) {
  const { t } = useLanguage();
  const tone = TONES[status] || "warn";
  return (
    <span className="inline-block shrink-0 whitespace-nowrap rounded px-2 py-0.5 text-xs font-semibold" style={{ backgroundColor: `var(--${tone}-bg)`, color: `var(--${tone}-text)` }}>
      {t(status)}
    </span>
  );
}
