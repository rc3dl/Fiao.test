import { useLanguage } from "@/contexts/LanguageContext";
import { muted } from "@/components/shared/styles";

// Hay clientes y ninguno debe: se dice en grande, sin emoji (cada teléfono lo dibuja a su manera).
export default function AllSettled() {
  const { t } = useLanguage();
  return (
    <>
      <p className="text-2xl font-extrabold leading-tight tracking-tight" style={{ color: "var(--text)" }}>{t("Nobody owes you today.")}</p>
      <p className="mt-1.5 text-sm" style={muted}>{t("When you give credit, write it down and FIA'O will tell you when to collect it.")}</p>
    </>
  );
}
