import { useLanguage } from "@/contexts/LanguageContext";
import { money } from "@/lib/credit";

// De lo que te deben (total > 0), cuánto ya venció y cuánto está a tiempo. Las cifras van escritas: la barra solo las compara.
export function OwedBar({ total, overdue }) {
  return (
    <div aria-hidden="true" className="relative h-3.5 overflow-hidden rounded-full" style={{ backgroundColor: "#F9D103" }}>
      {overdue > 0 && (
        <span
          className="absolute inset-y-0 left-0 rounded-r-full border-r-[3px] transition-[width] duration-300 ease-out"
          style={{ width: `${Math.max(3, (overdue / total) * 100)}%`, backgroundColor: "var(--accent-text)", borderColor: "var(--surface)" }}
        />
      )}
    </div>
  );
}

export default function DebtBar({ total, overdue, overdueCustomers }) {
  const { t } = useLanguage();
  const parts = [
    { label: t("Overdue"), value: overdue, color: "var(--accent-text)", detail: overdue > 0 ? t(overdueCustomers === 1 ? "1 customer" : "{count} customers", { count: overdueCustomers }) : "" },
    { label: t("Not due yet"), value: Math.max(0, total - overdue), color: "#F9D103", detail: "" },
  ];
  return (
    <div>
      <OwedBar total={total} overdue={overdue} />
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm">
        {parts.map((part) => (
          <div key={part.label} className="flex items-baseline gap-2">
            <dt className="flex items-center gap-2" style={{ color: "var(--text-muted)" }}>
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: part.color }} />{part.label}
            </dt>
            <dd className="fiao-num font-bold" style={{ color: "var(--text)" }}>
              {money(part.value)}
              {part.detail && <span className="ml-1.5 font-medium" style={{ color: "var(--text-muted)" }}>· {part.detail}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
