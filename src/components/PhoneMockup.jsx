import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import Logo from "@/components/shared/Logo";
import { BarChart3, House, Package, UserCircle, Users } from "lucide-react";

// A CSS-built smartphone mockup showing the FIA'O app interface, matching the hero reference.
export default function PhoneMockup() {
  const { t } = useLanguage();
  const debts = [
    { initial: "J", name: "Juan Pérez", amount: "B/. 45.00" },
    { initial: "A", name: "Ana Torres", amount: "B/. 120.00" },
    { initial: "P", name: "Pedro Ruiz", amount: "B/. 32.50" },
    { initial: "R", name: "Rosa Díaz", amount: "B/. 18.75" },
  ];

  return (
    <div className="relative mx-auto" style={{ width: "280px" }}>
      {/* Phone frame */}
      <div className="rounded-[2.5rem] p-2.5 shadow-2xl" style={{ backgroundColor: "#1A1A1A", boxShadow: "0 30px 60px rgba(0,0,0,0.35)" }}>
        {/* Screen */}
        <div className="relative rounded-[2rem] overflow-hidden" style={{ backgroundColor: "#FFFFFF", height: "540px" }}>
          {/* Notch */}
          <div className="relative flex justify-center ">
            <div className="absolute top-1.5 w-20 h-1.5 rounded-full bg-black/80" />
          </div>

          {/* App header */}
          <div className="px-5 pt-6 pb-4" style={{ backgroundColor: "#B91C1C" }}>
            <div className="flex items-center justify-between">
              <Logo className="h-4" />
              <UserCircle className="w-7 h-7 text-white" aria-hidden="true" />
            </div>
            <p className="text-white text-sm mt-3 font-medium">{t("Good morning, John 👋")}</p>
            <p className="text-white text-[11px]">{t("Total balance to collect")}</p>
            <p className="text-white font-bold text-2xl mt-0.5">B/. 1,240.50</p>
          </div>

          {/* Debt list */}
          <div className="px-4 py-4 space-y-2.5">
            {debts.map((d, i) => (
              <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl" style={{ backgroundColor: "#FFFBEB" }}>
                <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm text-white" style={{ backgroundColor: "#B91C1C" }}>
                  {d.initial}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold" style={{ color: "#2D2926" }}>{d.name}</p>
                  <p className="text-[11px]" style={{ color: "#6B6357" }}>{t("Owes")}</p>
                </div>
                <span className="text-sm font-bold" style={{ color: "#B91C1C" }}>{d.amount}</span>
              </div>
            ))}
          </div>

          <div aria-hidden="true" className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-full p-1.5 text-[#F4EAD5]" style={{ backgroundColor: "#2D2926" }}>
            <span className="flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold" style={{ backgroundColor: "#F9D103", color: "#2D2926" }}><House className="h-4 w-4" /> {t("nav.home")}</span>
            {[Users, Package, BarChart3].map((Icon, i) => <span key={i} className="flex h-10 w-11 items-center justify-center"><Icon className="h-[18px] w-[18px]" /></span>)}
          </div>
        </div>
      </div>
    </div>
  );
}
