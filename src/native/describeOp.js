// Textos legibles para el panel de sincronización. Los nombres y notas son datos del comerciante y no se traducen.
import { lineCents } from "../lib/products.js";
import { LANGUAGE_METADATA } from "../lib/languageMetadata.js";

const TEXT = {
  es: {
    "client.create": (name) => "Nuevo cliente" + (name ? ": " + name : ""),
    "client.update": (name) => "Cliente editado" + (name ? ": " + name : ""),
    "client.archive": (name) => "Cliente archivado" + (name ? ": " + name : ""),
    "product.create": (name) => "Nuevo producto" + (name ? ": " + name : ""),
    "product.update": (name) => "Producto editado" + (name ? ": " + name : ""),
    "product.archive": (name) => "Producto quitado" + (name ? ": " + name : ""),
    "credit.fiado": (name, amount) => "Fiado de " + amount + (name ? " a " + name : ""),
    "credit.pago": (name, amount) => "Pago de " + amount + (name ? " de " + name : ""),
    "sale.fiado": (name, amount) => "Venta fiada" + (amount ? " de " + amount : "") + (name ? " a " + name : ""),
    "reminder.log": (name) => "WhatsApp abierto para recordar" + (name ? " a " + name : ""),
    "profile.update": () => "Ajustes del negocio",
  },
  en: {
    "client.create": (name) => "New customer" + (name ? ": " + name : ""),
    "client.update": (name) => "Customer edited" + (name ? ": " + name : ""),
    "client.archive": (name) => "Customer archived" + (name ? ": " + name : ""),
    "product.create": (name) => "New product" + (name ? ": " + name : ""),
    "product.update": (name) => "Product edited" + (name ? ": " + name : ""),
    "product.archive": (name) => "Product removed" + (name ? ": " + name : ""),
    "credit.fiado": (name, amount) => "Credit of " + amount + (name ? " to " + name : ""),
    "credit.pago": (name, amount) => "Payment of " + amount + (name ? " from " + name : ""),
    "sale.fiado": (name, amount) => "Credit sale" + (amount ? " of " + amount : "") + (name ? " to " + name : ""),
    "reminder.log": (name) => "WhatsApp opened to remind" + (name ? " " + name : ""),
    "profile.update": () => "Business settings",
  },
  "zh-Hans": {
    "client.create": (name) => "新增客户" + (name ? "：" + name : ""),
    "client.update": (name) => "编辑客户" + (name ? "：" + name : ""),
    "client.archive": (name) => "已归档客户" + (name ? "：" + name : ""),
    "product.create": (name) => "新增商品" + (name ? "：" + name : ""),
    "product.update": (name) => "编辑商品" + (name ? "：" + name : ""),
    "product.archive": (name) => "已移除商品" + (name ? "：" + name : ""),
    "credit.fiado": (name, amount) => "登记赊账：" + amount + (name ? "，客户：" + name : ""),
    "credit.pago": (name, amount) => "收到款项 " + amount + (name ? "，客户：" + name : ""),
    "sale.fiado": (name, amount) => "赊账销售" + (amount ? "，金额：" + amount : "") + (name ? "，客户：" + name : ""),
    "reminder.log": (name) => "已打开 WhatsApp，准备发送提醒" + (name ? "：" + name : ""),
    "profile.update": () => "已更新店铺设置",
  },
  "zh-Hant-TW": {
    "client.create": (name) => "新增客戶" + (name ? "：" + name : ""),
    "client.update": (name) => "編輯客戶" + (name ? "：" + name : ""),
    "client.archive": (name) => "已封存客戶" + (name ? "：" + name : ""),
    "product.create": (name) => "新增商品" + (name ? "：" + name : ""),
    "product.update": (name) => "編輯商品" + (name ? "：" + name : ""),
    "product.archive": (name) => "已移除商品" + (name ? "：" + name : ""),
    "credit.fiado": (name, amount) => "登記賒帳：" + amount + (name ? "，客戶：" + name : ""),
    "credit.pago": (name, amount) => "收到款項 " + amount + (name ? "，客戶：" + name : ""),
    "sale.fiado": (name, amount) => "賒帳銷售" + (amount ? "，金額：" + amount : "") + (name ? "，客戶：" + name : ""),
    "reminder.log": (name) => "已開啟 WhatsApp，準備傳送提醒" + (name ? "：" + name : ""),
    "profile.update": () => "已更新店鋪設定",
  },
};

function saleTotal(items, products) {
  let cents = 0;
  for (const item of items || []) {
    const product = products.find((candidate) => candidate.id === item.product_id);
    if (!product) return null;
    cents += lineCents(product.price, item.quantity);
  }
  return cents / 100;
}

export function describeOp(op, language, money = (value) => String(value), data = null) {
  const texts = TEXT[language] || TEXT.en;
  const client = op.payload?.client_id && data?.clients?.find((candidate) => candidate.id === op.payload.client_id);
  const name = op.payload?.name || op.before?.name || client?.name || "";
  const value = op.type === "sale.fiado" ? saleTotal(op.payload?.items, data?.products || []) : op.payload?.amount;
  const amount = value === undefined || value === null ? "" : money(Number(value));
  return (texts[op.type] || (() => op.type))(name, amount);
}

const CONFLICT_FIELD_KEYS = {
  client_id: "Customer",
  product_id: "Product",
  name: "Name",
  phone: "Phone",
  credit_limit: "Credit limit",
  amount: "Amount",
  description: "Description",
  due_date: "Due date",
  note: "Note",
  category: "Category",
  price: "Price",
  stock: "Stock",
  unit: "Unit",
  min_stock: "Minimum stock",
  image_url: "Product image",
  items: "Items",
  default_credit_limit: "Default credit limit",
  default_due_days: "Days to pay",
  auto_block: "Automatic blocking",
  notifications_enabled: "Notifications",
  store_name: "Store name",
  full_name: "Full name",
  ruc: "RUC / ID",
  address: "Address",
  message: "Message",
};

export function conflictFieldLabel(field, operationType) {
  if (field === "name" && String(operationType || "").startsWith("product.")) return "Product name";
  return CONFLICT_FIELD_KEYS[field] || String(field).replaceAll("_", " ");
}

export function formatConflictValue(value, t = (key) => key) {
  if (typeof value === "boolean") return t(value ? "Enabled" : "Disabled");
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function conflictLines(op) {
  const server = op.server || {};
  return Object.keys(op.payload || {})
    .filter((key) => String(op.payload[key] ?? "") !== String(server[key] ?? ""))
    .map((key) => ({ field: key, mine: op.payload[key] ?? "—", server: server[key] ?? "—" }));
}

export function timeAgo(iso, language, now = Date.now()) {
  if (!iso) return null;
  const seconds = Math.round((Date.parse(iso) - now) / 1000);
  const locale = LANGUAGE_METADATA[language]?.locale || LANGUAGE_METADATA.en.locale;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(0, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}
