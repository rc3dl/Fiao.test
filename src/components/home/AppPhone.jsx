import { Bell, House, LayoutGrid, Package, UserCircle, Users, Wallet } from "lucide-react";
import Logo from "@/components/shared/Logo";
import MobileDashboard from "@/native/MobileDashboard";
import { getDemoStoreName } from "@/components/home/landingTranslations.zh.js";
import { useLanguage } from "@/contexts/LanguageContext";

const DOCK = [
  { Icon: House, label: "nav.home" }, { Icon: Wallet, label: "nav.credit" }, { Icon: Users, label: "nav.clients" },
  { Icon: Package, label: "nav.products" }, { Icon: LayoutGrid, label: "More" },
];
const LOADED = (data) => ({ data, isError: false, isPending: false });

// El teléfono de la portada muestra la pantalla de inicio de la app de verdad (MobileDashboard), a escala y con datos de ejemplo.
// Si esa pantalla cambia, la portada cambia con ella. No se puede tocar ni leer con lector: el texto alternativo la resume.
export default function AppPhone({ demo, label }) {
  const { t, language } = useLanguage();
  return (
    <div role="img" aria-label={label} className="fiao-phone">
      <div aria-hidden="true" {...{ inert: "" }} className="fiao-phone-screen">
        <div className="fiao-phone-app">
          <div className="flex items-center gap-2 rounded-b-[22px] px-4 pb-3 pt-9 text-white" style={{ backgroundColor: "var(--navbar-bg)" }}>
            <Logo className="mr-auto h-5" />
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15"><Bell className="h-5 w-5" /></span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15"><UserCircle className="h-6 w-6" /></span>
          </div>
          <MobileDashboard
            headingLevel="p" name={getDemoStoreName(language)} query={LOADED(demo)} overview={demo.overview} debtors={demo.debtors}
            entries={demo.entries} names={demo.names} lowStock={[]} clients={demo.clients} today={demo.today}
          />
          <div className="fiao-dock">
            <span className="fiao-dock-mark" />
            {DOCK.map(({ Icon, label }, i) => (
              <span key={label} className={`fiao-tab ${i ? "" : "is-active"}`}><Icon className="h-5 w-5" strokeWidth={i ? 2 : 2.5} /><span className="fiao-tab-label">{t(label)}</span></span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
