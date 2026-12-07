import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import BrandLogo from "@/components/brand/BrandLogo";

// Maqueta del teléfono con la pantalla de inicio de la app Android (MobileDashboard).
// Reproduce su estructura y textos con los colores propios de Android (rojo de fondo, tarjeta crema),
// por eso usa valores fijos y no depende del tema de la web.
// DATOS DE DEMOSTRACIÓN coherentes: la suma de los saldos de la lista es el total por cobrar.
export const DEMO_DEBTORS = [
  { name: "Ana Torres", initials: "AT", amount: 520, overdue: 520 },
  { name: "Luis Herrera", initials: "LH", amount: 310.5, overdue: 0 },
  { name: "María Pérez", initials: "MP", amount: 250, overdue: 0 },
  { name: "Carlos Ruiz", initials: "CR", amount: 160, overdue: 0 },
];
export const DEMO_TOTAL = DEMO_DEBTORS.reduce((sum, d) => sum + d.amount, 0);
export const demoMoney = (value) => `B/. ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const INK = "#2D2926";
const MUTED = "#6B6357";
const CREAM = "#FFFBEB";
const BORDER = "#F0E6C5";

export default function PhoneMockup() {
  const { t, language } = useLanguage();
  const shown = DEMO_DEBTORS.slice(0, 2);

  return (
    <div className="relative mx-auto" style={{ width: "min(280px, 100%)" }} role="img" aria-label={language === "es" ? "Pantalla del teléfono con datos de demostración" : "Phone screen with demo data"}>
      {/* Marco del dispositivo */}
      <div style={{ backgroundColor: "#1A1A1A", borderRadius: "2.25rem", padding: "0.6rem" }}>
        <div style={{ backgroundColor: "#B91C1C", borderRadius: "1.7rem", height: "540px", overflow: "hidden", position: "relative" }}>
          {/* Barra superior: logo */}
          <div style={{ display: "flex", alignItems: "center", padding: "1.1rem 1rem 0.5rem" }}>
            <BrandLogo height={26} />
          </div>

          <div style={{ padding: "0.25rem 0.9rem 0" }}>
            <p style={{ color: "#FFFFFF", fontWeight: 800, fontSize: "1.15rem", lineHeight: 1.15 }}>{t("Welcome back, Tienda Demo 👋")}</p>

            {/* Resumen: la deuda pendiente manda */}
            <div style={{ marginTop: "0.8rem", backgroundColor: CREAM, borderRadius: "1.2rem", padding: "0.9rem", color: INK }}>
              <p style={{ fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: MUTED }}>{t("Outstanding Debt")}</p>
              <p className="fx-num" style={{ marginTop: "0.35rem", fontWeight: 800, fontSize: "1.75rem", lineHeight: 1 }}>
                <span style={{ background: "linear-gradient(transparent 60%, rgba(249,209,3,0.9) 60%, rgba(249,209,3,0.9) 92%, transparent 92%)", padding: "0 0.1em" }}>{demoMoney(DEMO_TOTAL)}</span>
              </p>
              <p style={{ marginTop: "0.55rem", display: "inline-block", backgroundColor: "#FEE2E2", color: "#991B1B", borderRadius: "9999px", padding: "0.15rem 0.6rem", fontSize: "0.68rem", fontWeight: 700 }}>
                {t("1 overdue")}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginTop: "0.75rem" }}>
                <div style={{ backgroundColor: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: "0.8rem", padding: "0.55rem" }}>
                  <p className="fx-num" style={{ fontWeight: 700, fontSize: "0.9rem" }}>{demoMoney(85)}</p>
                  <p style={{ fontSize: "0.6rem", color: MUTED }}>{t("Payments Today")}</p>
                </div>
                <div style={{ backgroundColor: "#FFFFFF", border: `1px solid ${BORDER}`, borderRadius: "0.8rem", padding: "0.55rem" }}>
                  <p className="fx-num" style={{ fontWeight: 700, fontSize: "0.9rem" }}>{DEMO_DEBTORS.length}</p>
                  <p style={{ fontSize: "0.6rem", color: MUTED }}>{t("Customers with Debt")}</p>
                </div>
              </div>
            </div>

            {/* A quién cobrar */}
            <p style={{ color: "#FFFFFF", fontWeight: 700, fontSize: "0.95rem", margin: "1rem 0 0.5rem" }}>{t("Who to collect")}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {shown.map((d) => (
                <div key={d.name} style={{ backgroundColor: CREAM, borderRadius: "1rem", padding: "0.65rem 0.75rem", color: INK }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.55rem" }}>
                    <span style={{ width: "2rem", height: "2rem", borderRadius: "9999px", backgroundColor: "#B91C1C", color: "#FFFFFF", fontSize: "0.7rem", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{d.initials}</span>
                    <span style={{ fontSize: "0.8rem", fontWeight: 700 }}>{d.name}</span>
                  </div>
                  <p className="fx-num" style={{ marginTop: "0.4rem", fontWeight: 800, fontSize: "1.2rem", color: "#B91C1C" }}>{demoMoney(d.amount)}</p>
                  <p style={{ fontSize: "0.66rem", color: d.overdue > 0 ? "#991B1B" : "#6F6659" }}>
                    {d.overdue > 0 ? t(`Overdue ${demoMoney(d.overdue)}`) : t("Pending since today")}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
