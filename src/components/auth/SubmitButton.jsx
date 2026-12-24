import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";

/** @param {{ busy: boolean, label: string, busyLabel: string, disabled?: boolean, type?: "submit" | "button", onClick?: () => void }} props */
export default function SubmitButton({ busy, label, busyLabel, disabled = false, type = "submit", onClick = undefined }) {
  const { t } = useLanguage();
  return (
    <Button type={type} onClick={onClick} className="w-full h-12 font-medium" disabled={busy || disabled}>
      {busy && <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />}
      {t(busy ? busyLabel : label)}
    </Button>
  );
}
