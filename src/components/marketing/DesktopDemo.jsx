import React from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import BrandLogo from "@/components/brand/BrandLogo";
import { DEMO_DEBTORS, DEMO_TOTAL, demoMoney } from "@/components/PhoneMockup";

// Representación fiel del inicio de la web de escritorio (shell + Dashboard) con DATOS DE DEMOSTRACIÓN.
// Usa las mismas etiquetas que la aplicación real. No es interactiva: se oculta a lectores de pantalla
// y el pie de figura explica qué es.
export default function DesktopDemo() {
  const { t, language } = useLanguage();
  const es = language === "es";
  const nav = [
    { label: t("nav.home"), active: true },
    { label: t("nav.creditPayments") },
    { label: t("nav.clients") },
    { label: t("nav.productsInventory") },
    { label: t("nav.reports") },
  ];
  const activity = [
    { name: "Luis Herrera", paid: true, amount: 60, when: es ? "Hoy" : "Today" },
    { name: "Ana Torres", paid: false, amount: 45, when: es ? "Hoy" : "Today" },
    { name: "María Pérez", paid: false, amount: 32.5, when: es ? "Ayer" : "Yesterday" },
  ];

  return (
    <figure className="m-0 min-w-0">
      <div className="fx-frame">
        <div className="fx-frame__bar">FIA'O · {t("nav.home")}</div>
        <div className="fx-demo-scroll">
          <div className="fx-demo" aria-hidden="true">
            <div className="fx-demo__screen">
              <div className="fx-demo__side">
                <div style={{ padding: "0.2em 0.5em 0.9em" }}><BrandLogo height={26} /></div>
                {nav.map((item) => (
                  <div key={item.label} className={`fx-demo__item${item.active ? " is-active" : ""}`}>{item.label}</div>
                ))}
              </div>
              <div className="fx-demo__main">
                <div>
                  <p className="fx-demo__h">{t("Welcome back, Tienda Demo 👋")}</p>
                </div>
                <div className="fx-demo__kpis">
                  <div className="fx-demo__kpi"><small>{t("Outstanding Debt")}</small><strong>{demoMoney(DEMO_TOTAL)}</strong></div>
                  <div className="fx-demo__kpi"><small>{t("Payments Today")}</small><strong>{demoMoney(85)}</strong></div>
                  <div className="fx-demo__kpi"><small>{t("Customers with Debt")}</small><strong>{DEMO_DEBTORS.length}</strong></div>
                  <div className="fx-demo__kpi"><small>{t("Overdue")}</small><strong>1</strong></div>
                </div>
                <div className="fx-demo__cols">
                  <div className="fx-demo__panel">
                    <h3>{t("Who to collect")}</h3>
                    {DEMO_DEBTORS.slice(0, 3).map((d) => (
                      <div key={d.name} className="fx-demo__row">
                        <div>
                          <b>{d.name}</b>
                          <small>{d.overdue > 0 ? t(`Overdue ${demoMoney(d.overdue)}`) : t("Pending since today")}</small>
                        </div>
                        <b className="is-debt">{demoMoney(d.amount)}</b>
                      </div>
                    ))}
                  </div>
                  <div className="fx-demo__panel">
                    <h3>{t("Recent activity")}</h3>
                    {activity.map((a) => (
                      <div key={a.name + a.when} className="fx-demo__row">
                        <div>
                          <b>{a.name}</b>
                          <small>{a.paid ? t("Paid") : t("New debt")} · {a.when}</small>
                        </div>
                        <b>{a.paid ? "− " : ""}{demoMoney(a.amount)}</b>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <figcaption className="fx-caption mt-3 fx-text-faint">
        {es ? "Inicio de FIA'O en la computadora. Datos de demostración." : "FIA'O home on a computer. Demo data."}
      </figcaption>
    </figure>
  );
}
