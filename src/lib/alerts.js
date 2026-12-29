// Avisos de la campana: qué cuentas están vencidas, cuáles vencen hoy y qué productos se están acabando.
import { money } from "@/lib/credit";
import { formatQty } from "@/lib/products";

export function buildAlerts({ clients = [], lowStock = [] }, language = "en") {
  const zhHans = language === "zh-Hans";
  const zhHant = language === "zh-Hant-TW";
  const es = language === "es";
  const chinese = zhHans || zhHant;

  const overdue = clients
    .filter((client) => client.overdue > 0)
    .sort((a, b) => b.overdue - a.overdue)
    .map((client) => {
      const title = chinese
        ? client.name + " 的欠款已逾期"
        : es
          ? client.name + " tiene un pago vencido"
          : client.name + " is overdue";
      let detail;
      if (chinese) {
        detail = (zhHans ? "逾期金额：" : "逾期金額：") + money(client.overdue);
        if (client.dueToday > 0) detail += (zhHans ? "；另有今日到期款项：" : "；另有今日到期款項：") + money(client.dueToday);
      } else {
        detail = (es ? money(client.overdue) + " vencido desde la fecha de pago" : money(client.overdue) + " past the due date")
          + (client.dueToday > 0 ? (es ? ". Hoy vencen " + money(client.dueToday) + " más" : ". " + money(client.dueToday) + " more due today") : "");
      }
      return { id: "overdue-" + client.id, type: "overdue", title, detail, to: "/clients" };
    });

  const dueToday = clients
    .filter((client) => client.dueToday > 0 && !(client.overdue > 0))
    .sort((a, b) => b.dueToday - a.dueToday)
    .map((client) => ({
      id: "today-" + client.id,
      type: "today",
      title: chinese
        ? client.name + " 的欠款今天到期"
        : es
          ? "Hoy vence la cuenta de " + client.name
          : client.name + "'s account is due today",
      detail: money(client.dueToday),
      to: "/clients",
    }));

  const units = {
    "zh-Hans": { unit: "件", lb: "磅", kg: "公斤", bottle: "瓶", pack: "包", box: "箱", bag: "袋", liter: "升" },
    "zh-Hant-TW": { unit: "件", lb: "磅", kg: "公斤", bottle: "瓶", pack: "包", box: "箱", bag: "袋", liter: "公升" },
  };
  const stock = [...lowStock]
    .sort((a, b) => Number(a.stock) - Number(b.stock))
    .map((product) => {
      const out = Number(product.stock) <= 0;
      const quantity = Number(product.stock);
      let title;
      let detail;
      if (chinese) {
        const unit = units[language][product.unit] || product.unit;
        if (zhHans) {
          title = out ? product.name + " 已售罄" : product.name + " 库存偏低";
          detail = out
            ? "请补充库存后再继续销售。"
            : "剩余 " + formatQty(product.stock) + " " + unit + "（提醒阈值：" + formatQty(product.min_stock) + "）";
        } else {
          title = out ? product.name + " 已售罄" : product.name + " 庫存偏低";
          detail = out
            ? "請補充庫存後再繼續銷售。"
            : "剩餘 " + formatQty(product.stock) + " " + unit + "（提醒門檻：" + formatQty(product.min_stock) + "）";
        }
      } else {
        const spanishUnit = {
          unit: quantity === 1 ? "unidad" : "unidades",
          lb: "lb",
          kg: "kg",
          bottle: quantity === 1 ? "botella" : "botellas",
          pack: quantity === 1 ? "paquete" : "paquetes",
          box: quantity === 1 ? "caja" : "cajas",
          bag: quantity === 1 ? "bolsa" : "bolsas",
          liter: quantity === 1 ? "litro" : "litros",
        }[product.unit] || product.unit;
        title = es
          ? (out ? product.name + " está agotado" : product.name + " tiene pocas existencias")
          : (out ? product.name + " is out of stock" : product.name + " is running low");
        detail = es
          ? (out ? "Repón existencias para seguir vendiendo." : formatQty(product.stock) + " " + spanishUnit + " disponibles (alerta en " + formatQty(product.min_stock) + ")")
          : (out ? "Restock it to keep selling." : formatQty(product.stock) + " " + (product.unit === "unit" ? "units" : product.unit) + " left (alert at " + formatQty(product.min_stock) + ")");
      }
      return { id: "stock-" + product.id, type: "stock", title, detail, to: "/products" };
    });

  return [...overdue, ...dueToday, ...stock];
}

export function badgeText(count) {
  return count > 9 ? "9+" : String(count);
}

export function countAlerts(alerts) {
  const count = (type) => alerts.filter((alert) => alert.type === type).length;
  return { overdue: count("overdue"), stock: count("stock") };
}
