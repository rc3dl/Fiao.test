import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "lucide-react";
import { PANAMA_PATH, PANAMA_SIZE, PROVINCES } from "@/components/home/panama";
import BrandRing from "@/components/shared/BrandRing";
import Logo from "@/components/shared/Logo";
import { useLanguage } from "@/contexts/LanguageContext";
import { readStoreDraft, saveStoreDraft } from "@/lib/storeDraft";

const CAPITAL = PROVINCES.find(({ name }) => name === "Panamá");
const percent = (value, total) => `${(value / total) * 100}%`;

// Panamá cosido como la libreta. No enseña comercios de nadie: la única tienda del mapa es la de quien está mirando.
// Escribe el nombre en la portada de su libreta, elige su provincia y el rótulo aparece en su sitio.
export default function StoreNotebook() {
  const { language } = useLanguage();
  const es = language === "es";
  const [draft, setDraft] = useState(() => ({ store_name: "", province: "", ...readStoreDraft() }));
  const place = PROVINCES.find(({ name }) => name === draft.province) ?? CAPITAL;
  const change = (field, value) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    saveStoreDraft(next);
  };

  // Tocar el mapa elige el punto más cercano. Con teclado o lector se usa la lista de la libreta.
  const pick = (event) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * PANAMA_SIZE.width;
    const y = ((event.clientY - box.top) / box.height) * PANAMA_SIZE.height;
    const distance = (p) => Math.hypot(p.x - x, p.y - y);
    change("province", PROVINCES.reduce((best, p) => (distance(p) < distance(best) ? p : best)).name);
  };

  return (
    <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-10 px-6 py-16 sm:py-20 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
      <div className="min-w-0">
        <h2 className="max-w-xl text-balance text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
          {es ? "El corazón de cada comunidad es su comercio" : "Every community's heart is its corner store"}
        </h2>
        <p className="mt-4 max-w-md text-balance text-lg leading-relaxed text-white">
          {es ? "Ponle nombre al tuyo y mira cómo queda en el mapa." : "Name yours and see it on the map."}
        </p>

        <div aria-hidden="true" data-panama-map="" onClick={pick} className="relative mt-16 cursor-pointer sm:mt-20">
          <svg viewBox={`0 0 ${PANAMA_SIZE.width} ${PANAMA_SIZE.height}`} className="block w-full overflow-visible">
            <path d={PANAMA_PATH} className="fiao-patch" />
            <path d={PANAMA_PATH} className="fiao-patch-stitch" />
            {PROVINCES.map(({ name, x, y }) => <circle key={name} cx={x} cy={y} r="5.5" className="fiao-patch-dot" />)}
          </svg>
          <div key={place.name} className="fiao-sign" style={{ left: percent(place.x, PANAMA_SIZE.width), top: percent(place.y, PANAMA_SIZE.height) }}>
            <span className="fiao-sign-pin" />
            {/* El rótulo se corre hacia dentro cuanto más al borde está su punto: nunca se sale */}
            <span className="fiao-sign-board" style={{ transform: `translateX(-${percent(place.x, PANAMA_SIZE.width)})` }}>
              {draft.store_name.trim() || (es ? "Aquí va tu tienda" : "Your store goes here")}
            </span>
          </div>
        </div>
      </div>

      <div className="fiao-cover relative mx-auto w-full max-w-sm overflow-hidden rounded-[10px_28px_28px_10px] p-6 pl-11 text-white">
        <BrandRing size={230} className="-bottom-36 -right-28" />
        <div className="fiao-stitch relative rounded-[24px] px-6 pb-7 pt-6" style={{ backgroundColor: "#FFFBEB", color: "#2D2926" }}>
          <h3 className="text-sm font-bold">{es ? "Libreta de fiados" : "Credit notebook"}</h3>
          <label className="mt-4 block text-xs font-semibold" style={{ color: "#6B6357" }}>
            {es ? "Nombre de tu tienda" : "Your store's name"}
            <input
              type="text" value={draft.store_name} onChange={(e) => change("store_name", e.target.value)} maxLength={40} autoComplete="organization"
              className="fiao-line mt-1 text-xl font-extrabold"
            />
          </label>
          <label className="relative mt-4 block text-xs font-semibold" style={{ color: "#6B6357" }}>
            {es ? "Provincia o comarca" : "Province or comarca"}
            <select value={draft.province} onChange={(e) => change("province", e.target.value)} className="fiao-line mt-1 appearance-none pr-8 text-base font-bold">
              <option value="">{es ? "Elige la tuya" : "Choose yours"}</option>
              {PROVINCES.map(({ name }) => <option key={name}>{name}</option>)}
            </select>
            <ChevronDown className="pointer-events-none absolute bottom-3.5 right-1 h-4 w-4" style={{ color: "#B91C1C" }} />
          </label>
        </div>
        <div className="relative">
          <Link to="/register" className="mt-6 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full px-4 text-[0.9375rem] font-bold" style={{ backgroundColor: "#FFFFFF", color: "#B91C1C" }}>
            {es ? "Estrenar mi libreta" : "Start my notebook"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-4 max-w-[13rem] text-xs leading-relaxed text-white">
            {es ? "Al crear tu cuenta, estos datos ya estarán puestos." : "When you create your account, this will already be filled in."}
          </p>
          <Logo className="mt-6 h-6" />
        </div>
      </div>
    </div>
  );
}
