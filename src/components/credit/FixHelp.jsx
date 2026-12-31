import { ChevronDown } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { muted } from "@/components/shared/styles";

// Qué hacer con cada error. Compensar siempre con el movimiento contrario deja bien la deuda, pero falsea lo cobrado
// y puede tapar lo vencido (los pagos cubren primero lo más antiguo): por eso cada caso se explica aparte.
const CASES = [
  ["I wrote less than it was", "Add what was missing: another fiado with the same due date (today, if it was already overdue), or another payment. The account ends up exact."],
  ["I wrote a payment that was too high", "Add a credit sale for the difference, with \"Correction\" as the description and the due date the debt had (today, if it was already overdue). The debt ends up right, but Reports will count that payment and that fiado in full."],
  ["I wrote a fiado that was too high", "FIA'O can't cancel a fiado yet. If you make up for it with a payment, the debt ends up right, but that payment counts as money collected and can hide overdue debt for a few days. If it was an inventory sale, also fix the stock in Products."],
  ["I wrote it twice, or on another customer", "Follow the case above for a payment or a fiado, using the full amount. If it belonged to another customer, also write it on their account."],
];

export default function FixHelp() {
  const { t } = useLanguage();
  return (
    <details data-tour="credit-fix" className="fiao-details mt-3" style={{ borderTop: "1px solid var(--border-cream)" }}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 py-3 text-sm font-semibold" style={{ color: "var(--text)" }}>
        {t("Did you write something wrong?")}
        <ChevronDown className="h-5 w-5 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
      </summary>
      <p className="text-sm" style={muted}>{t("Entries can't be edited or deleted. Find your case:")}</p>
      <dl className="mt-3 space-y-3 text-sm leading-relaxed">
        {CASES.map(([title, text]) => (
          <div key={title}>
            <dt className="font-semibold" style={{ color: "var(--text)" }}>{t(title)}</dt>
            <dd style={muted}>{t(text)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-sm" style={muted}>{t("If FIA'O won't let you save the correction, it's because of the customer's limit or because the payment is higher than what they owe now.")}</p>
    </details>
  );
}
