import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, Store, Sun, X } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import NavTabs from "@/components/shell/NavTabs";
import SkipLink from "@/components/shell/SkipLink";
import LanguageButton from "@/components/shared/LanguageButton";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { TourMobileItems } from "@/tour/TourButton";
import Logo from "@/components/shared/Logo";

// Barra superior de la web en celular y tableta, con el menú completo desplegable.
export default function TopBar() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const Theme = isDark ? Sun : Moon;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="topbar">
      <SkipLink />
      <div className="flex h-[3.75rem] items-center justify-between gap-2 pl-4 pr-2">
        <Link to="/dashboard" aria-label={t("FIA'O, inicio")} className="flex min-h-11 items-center">
          <Logo className="h-6" />
        </Link>
        <div className="flex items-center">
          <LanguageButton className="cover-btn px-2" />
          <NotificationBell />
          <button data-tour="nav-menu" type="button" onClick={() => setOpen(!open)} aria-label={t("nav.toggleMenu")} aria-expanded={open} className="cover-btn">
            {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {open && (
        <nav aria-label={t("Main menu")} className="topbar-menu flex flex-col gap-0.5">
          <NavTabs onGo={close} />
          <Link to="/profile" onClick={close} aria-current={pathname === "/profile" ? "page" : undefined} className="spine-tab">
            <Store aria-hidden="true" /> {t("nav.profile")}
          </Link>
          <TourMobileItems onDone={close} />
          <button type="button" onClick={() => { toggleTheme(); close(); }} className="spine-tab">
            <Theme aria-hidden="true" /> {t(isDark ? "nav.lightMode" : "nav.darkMode")}
          </button>
        </nav>
      )}
    </header>
  );
}
