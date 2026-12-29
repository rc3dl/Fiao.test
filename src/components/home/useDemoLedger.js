import { useMemo, useState } from "react";
import { addDays, annotateEntries, computeClientStats, rankDebtors, summarize, todayPanama } from "@/lib/credit";

// Libreta de ejemplo de la portada. Los datos son inventados, pero los saldos salen de las mismas reglas que usa la app.
export const DEMO_STORE = "Tienda La Esquina";
const PEOPLE = [
  { id: "marisol", name: "Marisol Vega" },
  { id: "juan", name: "Juan Pérez" },
  { id: "ana", name: "Ana Torres" },
  { id: "pedro", name: "Pedro Ruiz" },
];
const NAMES = Object.fromEntries(PEOPLE.map((p) => [p.id, p.name]));

function entry(id, client_id, kind, amount, daysAgo, description = "") {
  const at = new Date(Date.now() - daysAgo * 86_400_000).toISOString();
  return { id, client_id, kind, amount, description, created_at: at, due_date: kind === "fiado" ? addDays(todayPanama(), 15 - daysAgo) : null };
}

const startEntries = (language) => {
  const es = language === "es";
  const simplified = language === "zh-Hans";
  const traditional = language === "zh-Hant-TW";
  return [
  entry("m2", "marisol", "pago", 5, 1),
  entry("m1", "marisol", "fiado", 10.95, 3, simplified ? "大米 5 磅、牛奶 2 瓶" : traditional ? "白米 5 磅、牛奶 2 瓶" : es ? "Arroz 5 lb, leche 2" : "Rice 5 lb, milk 2"),
  entry("p1", "pedro", "pago", 12.5, 4),
  entry("m0", "marisol", "fiado", 4.2, 9, simplified ? "面包和鸡蛋" : traditional ? "麵包和雞蛋" : es ? "Pan y huevos" : "Bread and eggs"),
  entry("a1", "ana", "fiado", 27.4, 6),
  entry("j1", "juan", "fiado", 45, 21),
  entry("p0", "pedro", "fiado", 32.5, 24),
  ];
};

export function useDemoLedger(language) {
  const [added, setAdded] = useState([]);
  const demo = useMemo(() => {
    const today = todayPanama();
    const entries = [...added, ...startEntries(language)];
    const clients = PEOPLE.map((p) => ({ ...p, ...computeClientStats(entries.filter((e) => e.client_id === p.id), today) }));
    return {
      today, entries, clients, names: NAMES,
      overview: summarize(clients, entries, today),
      debtors: rankDebtors(clients),
      marisol: clients[0],
      page: annotateEntries(entries.filter((e) => e.client_id === "marisol"), today),
    };
  }, [added, language]);

  const add = (kind, amount, description) => setAdded((rows) => [{ ...entry(`n${rows.length}`, "marisol", kind, amount, 0, description), isNew: true }, ...rows]);
  return { ...demo, add, changed: added.length > 0, reset: () => setAdded([]) };
}
