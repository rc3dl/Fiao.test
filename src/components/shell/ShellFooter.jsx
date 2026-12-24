import { Link } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";

// Pie de las pantallas internas: lo legal y el soporte, sin repetir el menú.
export default function ShellFooter() {
  const { t } = useLanguage();
  const link = "inline-flex min-h-11 items-center hover:underline";
  return (
    <footer className="shell-page !py-3" style={{ color: "var(--text-muted)" }}>
      <div className="flex flex-wrap items-center gap-x-5 border-t pt-3 text-xs" style={{ borderColor: "var(--rule)" }}>
        <span className="mr-auto">© {new Date().getFullYear()} FIA&apos;O</span>
        <Link to="/contact" className={link}>{t("nav.contact")}</Link>
        <Link to="/privacy" className={link}>{t("Privacy policy")}</Link>
        <Link to="/terms" className={link}>{t("Terms and conditions")}</Link>
      </div>
    </footer>
  );
}
