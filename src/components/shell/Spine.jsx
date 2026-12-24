import { Link, useLocation } from "react-router-dom";
import { Moon, Store, Sun } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import NavTabs from "@/components/shell/NavTabs";
import SkipLink from "@/components/shell/SkipLink";
import LanguageButton from "@/components/shared/LanguageButton";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { TourButton } from "@/tour/TourButton";
import Logo from "@/components/shared/Logo";

// Tapa de la libreta: menú lateral del escritorio.
export default function Spine() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const Theme = isDark ? Sun : Moon;
  return (
    <header className="spine">
      <SkipLink />
      <div className="mb-6 flex items-center justify-between pr-3">
        <Link to="/dashboard" aria-label={t("FIA'O, inicio")} className="ml-3.5 flex min-h-11 items-center">
          <Logo />
        </Link>
        <NotificationBell align="left" />
      </div>

      <nav data-tour="nav-links" aria-label={t("Main menu")} className="flex flex-col gap-1">
        <NavTabs />
      </nav>

      <div className="mt-auto">
        <Link data-tour="profile-link" to="/profile" aria-current={pathname === "/profile" ? "page" : undefined} aria-label={t("nav.profile")} className="spine-tab">
          <Store aria-hidden="true" />
          <span className="min-w-0 truncate">{user?.store_name || t("nav.profile")}</span>
        </Link>
        <div className="mt-2 flex items-center gap-1 pr-3">
          <LanguageButton className="cover-btn px-2" />
          <button data-tour="theme-toggle" type="button" onClick={toggleTheme} className="cover-btn" aria-label={t("nav.toggleTheme")}>
            <Theme className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
          <TourButton />
        </div>
      </div>
    </header>
  );
}
