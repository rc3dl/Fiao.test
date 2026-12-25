import { Lock, Mail } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import PasswordInput from "@/components/PasswordInput";
import { useLanguage } from "@/contexts/LanguageContext";
import { IS_NATIVE } from "@/native/useIsNative";

const box = "relative";
const icon = "absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground";

// En el teléfono no se abre el teclado solo: taparía la pantalla al entrar.
/** @param {{ value: string, onChange: (value: string) => void, label?: string, autoFocus?: boolean, invalid?: boolean }} props */
export function EmailField({ value, onChange, label = "Email", autoFocus = true, invalid = false }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <Label htmlFor="email">{t(label)}</Label>
      <div className={box}>
        <Mail className={icon} aria-hidden="true" />
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoFocus={autoFocus && !IS_NATIVE}
          placeholder={t("you@example.com")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={invalid || undefined}
          className="pl-10 h-12"
          required
        />
      </div>
    </div>
  );
}

/** @param {{ id: string, label: string, value: string, onChange: (value: string) => void, autoComplete: string, autoFocus?: boolean, action?: import("react").ReactNode, hint?: string, invalid?: boolean }} props */
export function PasswordField({ id, label, value, onChange, autoComplete, autoFocus = false, action = null, hint = "", invalid = false }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <Label htmlFor={id}>{t(label)}</Label>
        {action}
      </div>
      <div className={box}>
        <Lock className={icon} aria-hidden="true" />
        <PasswordInput
          id={id}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          placeholder="••••••••"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          aria-invalid={invalid || undefined}
          className="pl-10 h-12"
          required
        />
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs text-muted-foreground">{t(hint)}</p>}
    </div>
  );
}
