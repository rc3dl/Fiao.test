import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { yellowButton } from "@/components/shared/styles";

export default function PageNotFound() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  return (
    <main className="min-h-screen flex items-center justify-center p-6 text-center text-white" style={{ backgroundColor: "var(--page-bg)" }}>
      <div className="max-w-md">
        <p aria-hidden="true" className="text-7xl font-extrabold mb-4" style={{ color: "#F9D103", fontFamily: "Poppins" }}>404</p>
        <h1 className="text-2xl font-bold mb-3">{t("Page Not Found")}</h1>
        <p className="mb-6 break-words">{t("The page {path} does not exist.", { path: pathname })}</p>
        <Link to="/" className="inline-flex min-h-11 items-center px-6 rounded-full text-sm font-bold" style={yellowButton}>{t("Go Home")}</Link>
      </div>
    </main>
  );
}
