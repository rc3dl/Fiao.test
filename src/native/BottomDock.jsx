import React, { useLayoutEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Home, Wallet, Users, Package, LayoutGrid } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

const TABS = [
  { path: "/dashboard", icon: Home, label: "nav.home" },
  { path: "/credit", icon: Wallet, label: "nav.credit" },
  { path: "/clients", icon: Users, label: "nav.clients" },
  { path: "/products", icon: Package, label: "nav.products" },
];
const MORE_PATHS = ["/reports", "/contact", "/profile"];

// Con la letra del teléfono muy grande, los cinco nombres encogen juntos antes que cortarse.
function useFittedLabels(language) {
  const nav = useRef(/** @type {HTMLElement | null} */ (null));
  useLayoutEffect(() => {
    const node = nav.current;
    if (!node) return undefined;
    const fit = () => {
      const labels = /** @type {HTMLElement[]} */ ([...node.querySelectorAll(".fiao-tab-label")]);
      const scale = Math.min(1, ...labels.map((el) => (el.parentElement.clientWidth - 4) / el.offsetWidth));
      node.style.setProperty("--label-scale", String(scale));
    };
    fit();
    document.fonts?.ready.then(fit);
    const watch = new ResizeObserver(fit);
    watch.observe(node);
    return () => watch.disconnect();
  }, [language]);
  return nav;
}

// Barra inferior flotante: cinco pestañas con su nombre; la píldora amarilla se desliza hasta la activa.
export default function BottomDock({ moreOpen, onMore }) {
  const { pathname } = useLocation();
  const { t, language } = useLanguage();
  const nav = useFittedLabels(language);
  const index = moreOpen || MORE_PATHS.includes(pathname) ? TABS.length : TABS.findIndex(({ path }) => path === pathname);
  const tab = (i) => `fiao-tab ${i === index ? "is-active" : ""}`;

  return (
    <nav ref={nav} data-tour="nav-menu" className="fiao-dock" aria-label={t("nav.toggleMenu")}>
      {index >= 0 && <span className="fiao-dock-mark" aria-hidden="true" style={{ transform: `translateX(${index * 100}%)` }} />}
      {TABS.map(({ path, icon: Icon, label }, i) => (
        <Link key={path} to={path} aria-current={i === index ? "page" : undefined} className={tab(i)}>
          <Icon className="w-5 h-5 flex-shrink-0" strokeWidth={i === index ? 2.5 : 2} aria-hidden="true" />
          <span className="fiao-tab-label">{t(label)}</span>
        </Link>
      ))}
      <button type="button" onClick={onMore} aria-haspopup="dialog" aria-expanded={moreOpen} className={tab(TABS.length)}>
        <LayoutGrid className="w-5 h-5 flex-shrink-0" strokeWidth={index === TABS.length ? 2.5 : 2} aria-hidden="true" />
        <span className="fiao-tab-label">{t("More")}</span>
      </button>
    </nav>
  );
}
