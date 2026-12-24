import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { NAV_ITEMS } from "@/components/shell/navItems";

const MAIN = NAV_ITEMS.filter((item) => item.main);

// Barra inferior de la web en celular. La de Android es otra: src/native/BottomDock.jsx.
export default function TabBar() {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  return (
    <nav className="tabbar" aria-label={t("Main screens")}>
      {MAIN.map(({ path, label, icon: Icon }) => (
        <Link key={path} to={path} aria-current={pathname === path ? "page" : undefined}>
          <Icon aria-hidden="true" /> {t(label)}
        </Link>
      ))}
    </nav>
  );
}
