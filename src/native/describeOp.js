// Textos legibles para el panel de sincronización (puro: se puede probar sin la app).
import { lineCents } from "../lib/products.js";

const TEXT = {
  es: {
    "client.create": (n) => `Nuevo cliente${n ? `: ${n}` : ""}`,
    "client.update": (n) => `Cliente editado${n ? `: ${n}` : ""}`,
    "client.archive": (n) => `Cliente archivado${n ? `: ${n}` : ""}`,
    "product.create": (n) => `Nuevo producto${n ? `: ${n}` : ""}`,
    "product.update": (n) => `Producto editado${n ? `: ${n}` : ""}`,
    "product.archive": (n) => `Producto quitado${n ? `: ${n}` : ""}`,
    "credit.fiado": (n, a) => `Fiado de ${a}${n ? ` a ${n}` : ""}`,
    "credit.pago": (n, a) => `Pago de ${a}${n ? ` de ${n}` : ""}`,
    "sale.fiado": (n, a) => `Venta fiada${a ? ` de ${a}` : ""}${n ? ` a ${n}` : ""}`,
    "reminder.log": (n) => `WhatsApp abierto para recordar${n ? ` a ${n}` : ""}`,
    "profile.update": () => "Ajustes del negocio",
  },
  en: {
    "client.create": (n) => `New customer${n ? `: ${n}` : ""}`,
    "client.update": (n) => `Customer edited${n ? `: ${n}` : ""}`,
    "client.archive": (n) => `Customer archived${n ? `: ${n}` : ""}`,
    "product.create": (n) => `New product${n ? `: ${n}` : ""}`,
    "product.update": (n) => `Product edited${n ? `: ${n}` : ""}`,
    "product.archive": (n) => `Product removed${n ? `: ${n}` : ""}`,
    "credit.fiado": (n, a) => `Credit of ${a}${n ? ` to ${n}` : ""}`,
    "credit.pago": (n, a) => `Payment of ${a}${n ? ` from ${n}` : ""}`,
    "sale.fiado": (n, a) => `Credit sale${a ? ` of ${a}` : ""}${n ? ` to ${n}` : ""}`,
    "reminder.log": (n) => `WhatsApp opened to remind${n ? ` ${n}` : ""}`,
    "profile.update": () => "Business settings",
  },
};

// Importe estimado de una venta pendiente, con los precios guardados en el teléfono. null si falta algún producto.
function saleTotal(items, products) {
  let cents = 0;
  for (const item of items || []) {
    const product = products.find((p) => p.id === item.product_id);
    if (!product) return null;
    cents += lineCents(product.price, item.quantity);
  }
  return cents / 100;
}

// data = copia local { clients, products }: sirve para decir de quién es el fiado o el pago.
export function describeOp(op, language, money = (v) => String(v), data = null) {
  const texts = TEXT[language] || TEXT.en;
  const client = op.payload?.client_id && data?.clients?.find((c) => c.id === op.payload.client_id);
  const name = op.payload?.name || op.before?.name || client?.name || "";
  const value = op.type === "sale.fiado" ? saleTotal(op.payload?.items, data?.products || []) : op.payload?.amount;
  const amount = value === undefined || value === null ? "" : money(Number(value));
  return (texts[op.type] || (() => op.type))(name, amount);
}

// Campos que cambió mi edición frente a la versión del servidor (para revisar un conflicto)
export function conflictLines(op) {
  const server = op.server || {};
  return Object.keys(op.payload || {})
    .filter((key) => String(op.payload[key] ?? "") !== String(server[key] ?? ""))
    .map((key) => ({ field: key, mine: op.payload[key] ?? "—", server: server[key] ?? "—" }));
}

export function timeAgo(iso, language, now = Date.now()) {
  if (!iso) return null;
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const rtf = new Intl.RelativeTimeFormat(language === "es" ? "es" : "en", { numeric: "auto" });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}
