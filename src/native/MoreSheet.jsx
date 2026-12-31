import React from "react";
import { Link } from "react-router-dom";
import { BarChart3, Mail, UserCircle, Globe, Moon, Sun, CircleHelp, NotebookPen, ChevronRight, LayoutGrid, RefreshCw } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LANGUAGE_OPTIONS } from "@/lib/languageMetadata";
import { useTheme } from "@/contexts/ThemeContext";
import { useTour } from "@/tour/TourProvider";
import { getHelpTexts } from "@/tour/helpTexts";
import { useDialog } from "@/lib/useDialog";
import { addWidget } from "@/native/bridge";

const SECTIONS = [
  { path: "/reports", icon: BarChart3, label: "nav.reports" },
  { path: "/contact", icon: Mail, label: "nav.contact" },
  { path: "/profile", icon: UserCircle, label: "nav.profile" },
];

// Panel "Más": secciones secundarias y ajustes rápidos.
export default function MoreSheet({ open, onClose }) {
  const { t, language, setLanguage } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { canStart, pageHelpAvailable, start } = useTour();
  const texts = getHelpTexts(language);
  const box = useDialog({ open, onClose });

  if (!open) return null;

  const row = "fiao-row";
  const putWidget = async () => {
    onClose();
    const supported = await addWidget().catch(() => false);
    if (!supported) window.dispatchEvent(new CustomEvent("fiao:toast", { detail: t("Hold your finger on the home screen, choose Widgets and look for FIA'O.") }));
  };
  const tour = (scope) => {
    onClose();
    start(scope);
  };

  return (
    <div className="fiao-sheet-backdrop" onClick={onClose}>
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("More")} className="fiao-sheet" onClick={(e) => e.stopPropagation()}>
        <span className="fiao-grab" aria-hidden="true" />
        <h2 className="fiao-sheet-title">{t("More")}</h2>

        <div className="grid grid-cols-3 gap-3 mb-5">
          {SECTIONS.map(({ path, icon: Icon, label }) => (
            <Link key={path} to={path} onClick={onClose} className="fiao-tile">
              <span className="fiao-tile-icon"><Icon className="w-5 h-5 text-white" /></span>
              <span className="text-[13px] font-bold" style={{ color: "var(--text)" }}>{t(label)}</span>
            </Link>
          ))}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              window.dispatchEvent(new CustomEvent("fiao:open-sync"));
            }}
            className={row}
          >
            <RefreshCw className="w-5 h-5" style={{ color: "var(--accent-text)" }} />
            <span className="flex-1 text-left">{t("Sync and updates")}</span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
          <button type="button" onClick={putWidget} className={row}>
            <LayoutGrid className="w-5 h-5" style={{ color: "var(--accent-text)" }} />
            <span className="flex-1 text-left">{t("Put the summary on the home screen")}</span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
          <label className={row}>
            <Globe className="w-5 h-5 flex-shrink-0" style={{ color: "var(--accent-text)" }} />
            <span className="flex-1 text-left">{t("nav.language")}</span>
            <select value={language} onChange={(event) => setLanguage(event.target.value)} className="min-h-10 max-w-[10rem] rounded-xl border px-2 text-sm" style={{ backgroundColor: "var(--white)", color: "var(--text)", borderColor: "var(--field-border)" }}>
              {LANGUAGE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <button type="button" onClick={toggleTheme} className={row}>
            {isDark ? <Sun className="w-5 h-5" style={{ color: "var(--accent-text)" }} /> : <Moon className="w-5 h-5" style={{ color: "var(--accent-text)" }} />}
            <span className="flex-1 text-left">{isDark ? t("nav.lightMode") : t("nav.darkMode")}</span>
            <ChevronRight className="w-4 h-4 opacity-50" />
          </button>
          {canStart && pageHelpAvailable && (
            <button type="button" onClick={() => tour("page")} className={row}>
              <CircleHelp className="w-5 h-5" style={{ color: "var(--accent-text)" }} />
              <span className="flex-1 text-left">{texts.pageHelp}</span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          )}
          {canStart && (
            <button type="button" onClick={() => tour("all")} className={row}>
              <NotebookPen className="w-5 h-5" style={{ color: "var(--accent-text)" }} />
              <span className="flex-1 text-left">{texts.practiceName}</span>
              <ChevronRight className="w-4 h-4 opacity-50" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
