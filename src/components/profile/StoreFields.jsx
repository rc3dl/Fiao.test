import { Clock, MapPin, Wallet } from "lucide-react";
import IconField from "@/components/shared/IconField";
import Switch from "@/components/shared/Switch";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money, parseAmount } from "@/lib/credit";

// Campos que comparten Perfil y la configuración inicial.

export function LocationFields({ form, onChange, placeholder = undefined }) {
  const { t } = useLanguage();
  const field = (name, label) => (
    <IconField icon={MapPin} label={t(label)} name={name} value={form[name]} onChange={onChange} placeholder={placeholder} maxLength={200} />
  );
  return (
    <fieldset className="min-w-0 border-t pt-4 sm:col-span-2" style={{ borderColor: "var(--rule)" }}>
      <legend className="float-left mb-1 w-full text-sm font-semibold">{t("Store location (optional)")}</legend>
      <p className="clear-both mb-4 text-xs" style={muted}>{t("Fill in whichever details you have to identify your store's location.")}</p>
      <div className="grid sm:grid-cols-2 gap-4">
        {field("street", "Street or avenue")}
        {field("corregimiento", "Corregimiento")}
        {field("district", "District")}
        {field("province", "Province")}
        <div className="sm:col-span-2">{field("address_reference", "Store, plaza or additional reference")}</div>
      </div>
    </fieldset>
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
      <div className="mt-5 flex items-start justify-between gap-3 border-t pt-4" style={{ borderColor: "var(--rule)" }}>
        <div className="min-w-0">
          <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>{t("Automatic blocking")}</p>
          <p className="text-xs mt-0.5" style={muted}>{t("Stop new credit when it would take a customer over their limit.")}</p>
        </div>
        <Switch checked={form.auto_block} onChange={onAutoBlock} label={t("Automatic blocking")} />
      </div>
    </>
  );
}
