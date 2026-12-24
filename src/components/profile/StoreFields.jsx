import { useState } from "react";
import { ChevronDown, Clock, Wallet } from "lucide-react";
import IconField from "@/components/shared/IconField";
import Switch from "@/components/shared/Switch";
import { innerCardStyle, muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, parseAmount } from "@/lib/credit";

// Campos que comparten Perfil y la configuración inicial.

export function LocationFields({ form, onChange, placeholder = undefined }) {
  const { t } = useLanguage();
  const field = (name, label) => (
    <IconField label={t(label)} name={name} value={form[name]} onChange={onChange} placeholder={placeholder} maxLength={200} />
  );
  // Son cinco campos opcionales: plegados, no parecen obligatorios. Si ya hay algo escrito, se ve de entrada.
  const [open] = useState(() => ["street", "corregimiento", "district", "province", "address_reference"].some((name) => form[name]));
  return (
    <details open={open} className="fiao-details min-w-0 rounded-2xl sm:col-span-2" style={innerCardStyle}>
      <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-2xl px-4 text-sm font-semibold" style={{ color: "var(--text)" }}>
        {t("Store location (optional)")}
        <ChevronDown className="h-4 w-4 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
      </summary>
      <div className="grid gap-4 px-4 pb-4 pt-1 sm:grid-cols-2">
        {field("street", "Street or avenue")}
        {field("corregimiento", "Corregimiento")}
        {field("district", "District")}
        {field("province", "Province")}
        <div className="sm:col-span-2">{field("address_reference", "Store, plaza or additional reference")}</div>
      </div>
    </details>
  );
}

// limitHint: qué se dice bajo el límite, con {amount}.
export function RulesFields({ form, onChange, onAutoBlock, limitHint, daysHint }) {
  const { t } = useLanguage();
  const limit = parseAmount(form.default_credit_limit);
  return (
    <>
      <div className="grid sm:grid-cols-2 gap-4">
        <IconField icon={Wallet} label={t("Default credit limit (B/.)")} name="default_credit_limit" value={form.default_credit_limit} onChange={onChange} inputMode="decimal"
          hint={Number.isNaN(limit) ? t("Enter a number.") : t(limitHint, { amount: money(limit) })} />
        <IconField icon={Clock} label={t("Days to pay")} name="default_due_days" value={form.default_due_days} onChange={onChange} inputMode="numeric" hint={t(daysHint)} />
      </div>
      <div className="flex items-start justify-between gap-3 mt-5 p-4 rounded-2xl" style={innerCardStyle}>
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>{t("Automatic blocking")}</p>
          <p className="text-xs mt-0.5" style={muted}>{t("Stop new credit when it would take a customer over their limit.")}</p>
        </div>
        <Switch checked={form.auto_block} onChange={onAutoBlock} label={t("Automatic blocking")} />
      </div>
    </>
  );
}
