import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { muted } from "@/components/shared/styles";

export default function PageNotFound() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  return (
    <main className="flex min-h-screen items-center justify-center p-6 text-center" style={{ backgroundColor: "var(--page-bg)" }}>
      <div className="max-w-md">
        <h1 className="mb-3 font-heading text-[1.75rem] font-bold leading-tight tracking-tight">{t("Page Not Found")}</h1>
        <p className="mb-6 leading-relaxed [overflow-wrap:anywhere]" style={muted}>{t("The page {path} does not exist.", { path: pathname })}</p>
        <Link to="/" className="btn btn-primary">{t("Go Home")}</Link>
      </div>
    </main>
  );
}
