import { Link, useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { NAV_ITEMS } from "@/components/shell/navItems";

// Lista de pantallas del menú. La usan la tapa lateral (escritorio) y el menú desplegable (celular).
/** @param {{ onGo?: () => void }} props */
export default function NavTabs({ onGo = undefined }) {
  const { pathname } = useLocation();
  const { t } = useLanguage();
  return NAV_ITEMS.map(({ path, label, icon: Icon }) => (
    <Link key={path} to={path} onClick={onGo} aria-current={pathname === path ? "page" : undefined} className="spine-tab">
      <Icon aria-hidden="true" /> {t(label)}
    </Link>
  ));
}
