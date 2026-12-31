// Reglas del fiado. Toda la lógica de saldos y estados vive AQUÍ, en un solo lugar,
// para que Clients, Credit, Dashboard y Reports muestren siempre los mismos números.

// Trabajamos en centavos (enteros) para evitar errores de decimales (0.1 + 0.2).
const toCents = (n) => Math.round(Number(n || 0) * 100);

// Los formateadores de Intl cuestan mucho de crear y poco de usar: se crean una vez y se reutilizan.
const MONEY = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const PANAMA_YMD = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Panama" });
const dayMonthFormats = new Map();
function dayMonth(date, locale, timeZone) {
  const key = `${locale}|${timeZone}`;
  // En chino no se escribe el cero delante del día: 1月4日, no 1月04日.
  if (!dayMonthFormats.has(key)) dayMonthFormats.set(key, new Intl.DateTimeFormat(locale, { day: locale.startsWith("zh") ? "numeric" : "2-digit", month: "short", timeZone }));
  return dayMonthFormats.get(key).format(date).toUpperCase();
}

// 35 -> "B/. 35.00"   |   1450 -> "B/. 1,450.00"
export function money(value) {
  return `B/. ${MONEY.format(Number(value || 0))}`;
}

// Fecha de hoy en Panamá, como "2026-10-11".
export function todayPanama() {
  return PANAMA_YMD.format(new Date());
}

// Convierte una fecha-hora de la base de datos a la fecha de Panamá ("2026-10-11").
export function dateInPanama(timestamp) {
  return PANAMA_YMD.format(new Date(timestamp));
}

function daysBetween(fromYmd, toYmd) {
  const ms = Date.parse(`${toYmd}T00:00:00Z`) - Date.parse(`${fromYmd}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

const byDate = (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || String(a.id).localeCompare(String(b.id));

// Reparte los pagos de UN cliente entre sus fiados: cubren primero los más antiguos.
// Devuelve cada fiado, del más viejo al más nuevo, con lo que falta por pagar en centavos.
// Es la única copia de esta regla: la usan los saldos, el historial y los informes.
export function allocatePayments(entries) {
  let coverage = entries.filter((e) => e.kind === "pago").reduce((sum, e) => sum + toCents(e.amount), 0);
  return entries
    .filter((e) => e.kind === "fiado")
    .sort(byDate)
    .map((entry) => {
      const amount = toCents(entry.amount);
      const covered = Math.min(coverage, amount);
      coverage -= covered;
      return { entry, remaining: amount - covered };
    });
}

// Calcula la situación de UN cliente a partir de sus movimientos (fiados y pagos).
//   saldo   = fiados - pagos
//   vencido = lo que queda sin pagar de los fiados cuya fecha límite ya pasó
//   vence   = con la fecha límite de lo que falta por pagar: días de atraso, lo que vence hoy y días para la próxima
//   estado  = Overdue (hay vencido) | Pending (hay saldo) | On Time (saldo en cero)
export function computeClientStats(entries, today = todayPanama()) {
  const fiados = allocatePayments(entries);
  let balance = 0;
  let overdue = 0;
  let oldestPendingDate = null;
  let dueToday = 0;
  let lateSince = null; // la fecha límite más antigua sin pagar, que no siempre es la del primer fiado
  let nextDue = null;

  for (const { entry: f, remaining } of fiados) {
    if (remaining > 0) {
      balance += remaining;
      if (!oldestPendingDate) oldestPendingDate = dateInPanama(f.created_at);
      if (f.due_date && f.due_date < today) {
        overdue += remaining;
        if (!lateSince || f.due_date < lateSince) lateSince = f.due_date;
      } else if (f.due_date) {
        if (f.due_date === today) dueToday += remaining;
        if (!nextDue || f.due_date < nextDue) nextDue = f.due_date;
      }
    }
  }

  const status = overdue > 0 ? "Overdue" : balance > 0 ? "Pending" : "On Time";
  return {
    balance: balance / 100,
    overdue: overdue / 100,
    purchases: fiados.length,
    status,
    oldestPendingDate,
    daysPending: oldestPendingDate ? Math.max(0, daysBetween(oldestPendingDate, today)) : 0,
    daysOverdue: lateSince ? daysBetween(lateSince, today) : 0,
    dueToday: dueToday / 100,
    daysToDue: nextDue ? daysBetween(today, nextDue) : null,
  };
}

// "Ramón Batista" -> "RB"
export function initials(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join("");
}

// Teléfono opcional. Devuelve un texto de error, o "" si está bien.
export function validatePhone(value) {
  const v = (value || "").trim();
  if (!v) return "";
  if (!/^[+\d\s()-]+$/.test(v)) return "Use only numbers, spaces, + ( ) or -.";
  const digits = v.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return "Phone must have between 7 and 15 digits.";
  return "";
}

// Enlace para abrir WhatsApp con un mensaje ya escrito (gratis, sin API).
// En Panamá los números tienen 8 dígitos y el código del país es 507.
export function waLink(phone, text) {
  let digits = (phone || "").replace(/\D/g, "");
  if (!digits || validatePhone(phone)) return "";
  if (digits.length === 8) digits = `507${digits}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// Mensaje para WhatsApp; utiliza el idioma elegido en la interfaz.
export function reminderText({ name, balance, store, language = "es" }) {
  const first = (name || "").trim().split(/\s+/)[0] || "";
  const shop = store || (language === "zh-Hans" || language === "zh-Hant-TW" ? "本店" : language === "en" ? "our store" : "nuestro negocio");
  if (language === "zh-Hans") return "您好，提醒您在 " + shop + " 还有 " + money(balance) + " 欠款，方便时请结清，谢谢！";
  if (language === "zh-Hant-TW") return "您好，提醒您在 " + shop + " 還有 " + money(balance) + " 欠款，方便時請結清，謝謝！";
  if (language === "en") return "Hi " + first + ", this is a friendly reminder that you have an outstanding balance of " + money(balance) + " at " + shop + ". Thank you, and we hope to see you soon!";
  return "Hola " + first + ", te recordamos que tienes " + money(balance) + " pendiente en " + shop + ". ¡Gracias y te esperamos!";
}

// El movimiento más reciente de UN cliente.
export const lastEntry = (entries) => [...entries].sort(byDate).at(-1);

// Lo que se anotó, en un renglón y sin cortar un emoji por la mitad. Los compuestos pesan mucho en el enlace: cuentan por lo que ocupan.
function oneLine(text, max = 60) {
  const clean = text.replace(/\s+/g, " ").trim();
  const letters = typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter().segment(clean), (s) => s.segment) : Array.from(clean);
  // Un ideograma ocupa aproximadamente el doble que una letra latina; los emojis conservan su longitud completa.
  const units = (letter) => /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\u3000-\u303f\uff01-\uff60\uffe0-\uffe6]/u.test(letter)
    ? Math.max(2, letter.length)
    : letter.length;
  if (letters.reduce((sum, letter) => sum + units(letter), 0) <= max) return clean;
  let short = "";
  let used = 0;
  for (const letter of letters) {
    const width = units(letter);
    if (used + width >= max) break;
    short += letter;
    used += width;
  }
  return `${short}…`;
}

// La cuenta de UN cliente para WhatsApp: sus últimos movimientos, lo que ya debía antes de ellos y el total.
// "" si los renglones no suman el saldo: una cuenta que no cuadra no se manda.
export function accountText({ name, balance, entries, store, language = "es", locale, t = (value) => value, count = 5 }) {
  const cents = (entry) => (entry.kind === "pago" ? -1 : 1) * toCents(entry.amount);
  const sorted = [...entries].sort(byDate);
  const recent = sorted.slice(-count);
  const before = sorted.slice(0, -count).reduce((sum, entry) => sum + cents(entry), 0);
  if (recent.length === 0 || before + recent.reduce((sum, entry) => sum + cents(entry), 0) !== toCents(balance)) return "";

  const zhHans = language === "zh-Hans";
  const zhHant = language === "zh-Hant-TW";
  const chinese = zhHans || zhHant;
  const shop = store || (chinese ? "本店" : language === "en" ? "our store" : "nuestro negocio");
  const appLabels = zhHans
    ? { "Payment in full": "全额收款", "Partial payment": "部分收款", "Marked as paid": "已标记为结清", Payment: "收款", "Credit sale": "赊账销售" }
    : { "Payment in full": "全額收款", "Partial payment": "部分收款", "Marked as paid": "已標記為結清", Payment: "收款", "Credit sale": "賒帳銷售" };
  const labelEntry = (entry) => {
    const source = entry.description || (entry.kind === "pago" ? "Payment" : "Credit sale");
    return chinese ? (appLabels[source] || source) : describeEntry(entry, t);
  };

  if (chinese) {
    const heading = zhHans ? "您好，这是您在 " + shop + " 的账目：" : "您好，這是您在 " + shop + " 的帳目：";
    const previous = "之前欠：";
    const total = zhHans ? "现在欠：" : "現在欠：";
    const thanks = zhHans ? "谢谢！" : "謝謝！";
    return [
      heading,
      "",
      ...(sorted.length > count ? [previous + money(before / 100)] : []),
      ...recent.map((entry) => shortDate(entry.created_at, locale) + " · " + oneLine(labelEntry(entry)) + "：" + (entry.kind === "pago" ? "−" : "+") + " " + money(entry.amount)),
      "",
      total + money(balance) + "\n" + thanks,
    ].join("\n");
  }

  const es = language === "es";
  return [
    es ? "Hola " + firstName(name) + ", esta es tu cuenta en " + shop + ":" : "Hi " + firstName(name) + ", this is your account at " + shop + ":",
    "",
    ...(sorted.length > count ? [(es ? "Saldo anterior" : "Previous balance") + ": " + money(before / 100)] : []),
    ...recent.map((entry) => shortDate(entry.created_at, locale) + " · " + oneLine(labelEntry(entry)) + ": " + (entry.kind === "pago" ? "−" : "+") + " " + money(entry.amount)),
    "",
    es ? "Total pendiente: " + money(balance) + "\n¡Gracias y te esperamos!" : "Total owed: " + money(balance) + "\nThank you, and we hope to see you soon!",
  ].join("\n");
}

// Constancia de un pago ya guardado, con lo que queda después de él. No es una factura ni un recibo fiscal.
export function receiptText({ name, entry, balance, store, language = "es", locale }) {
  const paid = money(entry.amount);
  const day = shortDate(entry.created_at, locale);
  const first = firstName(name);
  if (language === "zh-Hans") {
    const shop = store || "本店";
    const remaining = balance > 0 ? "现在还欠 " + money(balance) : "目前没有欠款";
    return "您好，已收到您 " + day + " 在 " + shop + " 付的 " + paid + "。" + remaining + "。谢谢！";
  }
  if (language === "zh-Hant-TW") {
    const shop = store || "本店";
    const remaining = balance > 0 ? "現在還欠 " + money(balance) : "目前沒有欠款";
    return "您好，已收到您 " + day + " 在 " + shop + " 付的 " + paid + "。" + remaining + "。謝謝！";
  }
  if (language === "en") {
    return "Hi " + first + ", we received your payment of " + paid + " on " + day + " at " + (store || "our store") + ". " + (balance > 0 ? "You still owe " + money(balance) : "You owe nothing now") + ". Thank you!";
  }
  return "Hola " + first + ", recibimos tu pago de " + paid + " el " + day + " en " + (store || "nuestro negocio") + ". " + (balance > 0 ? "Te quedan " + money(balance) + " por pagar" : "No debes nada") + ". ¡Gracias!";
}

// ---------------------------------------------------------------------------
// Reglas para registrar fiados y pagos (se usan en la pantalla Credit)
// ---------------------------------------------------------------------------

// Lee un número escrito a mano, con punto o coma decimal y hasta 2 decimales. Devuelve NaN si no está claro.
//   "12.5" y "12,50" -> 12.5   |   "1,450.00" y "1.450,00" -> 1450
//   "7 5" -> NaN: ¿75 o 7.50? El espacio solo vale para separar miles ("1 450.00").
//   "1,450" -> NaN: ¿mil cuatrocientos cincuenta o 1.45? Se pregunta en vez de anotar una deuda mil veces menor.
export function parseDecimal(value) {
  let text = String(value ?? "").trim();
  if (/^\d{1,3}(\s\d{3})+[.,]\d{1,2}$/.test(text)) text = text.replace(/\s/g, "");
  if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(text)) text = text.replaceAll(",", "");
  else if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(text)) text = text.replaceAll(".", "");
  if (!/^(\d+([.,]\d{0,2})?|[.,]\d{1,2})$/.test(text)) return NaN;
  return Number(text.replace(",", "."));
}

// Importe escrito por el usuario: como parseDecimal, admitiendo el símbolo ("B/. 12.50").
export function parseAmount(value) {
  return parseDecimal(String(value ?? "").replace(/B\/\.?/gi, ""));
}

// Aviso para un importe que no se puede leer ("" si está bien). Lo usan los formularios de fiado y de pago.
export function amountProblem(text) {
  if (String(text ?? "").trim() === "") return "Enter an amount greater than 0.";
  return Number.isNaN(parseAmount(text)) ? "Write the amount without a thousands separator, for example 1450.50." : "";
}

// Límite individual escrito por el usuario. "" -> null (usa el del negocio); NaN si no es válido.
// Misma lectura que los demás importes (admite coma decimal) y tope de numeric(10,2).
export const MAX_AMOUNT = 99999999.99;
export function parseLimit(value) {
  if (value === null || value === undefined || String(value).trim() === "") return null;
  const n = parseAmount(value);
  return Number.isNaN(n) || n > MAX_AMOUNT ? NaN : n;
}

// Límite que se aplica a un cliente: el suyo, o el del negocio si no tiene.
export function effectiveLimit(client, settings) {
  const own = client?.credit_limit;
  return own === null || own === undefined ? Number(settings?.default_credit_limit ?? 100) : Number(own);
}

// ¿Se puede registrar este fiado? Devuelve un mensaje de error, o "" si está bien.
export function checkFiado({ amount, balance, limit, autoBlock }) {
  if (!(amount > 0)) return "Enter an amount greater than 0.";
  if (amount > MAX_AMOUNT) return "That amount is too high.";
  if (autoBlock && toCents(balance) + toCents(amount) > toCents(limit)) {
    const room = Math.max(0, toCents(limit) - toCents(balance)) / 100;
    return `Blocked: this credit would pass the limit of ${money(limit)}. Current debt is ${money(balance)} (room left: ${money(room)}).`;
  }
  return "";
}

// ¿Se puede registrar este pago? Devuelve un mensaje de error, o "" si está bien.
export function checkPayment({ amount, balance }) {
  if (!(balance > 0)) return "This customer has no debt.";
  if (!(amount > 0)) return "Enter an amount greater than 0.";
  if (toCents(amount) > toCents(balance)) return `The payment is higher than the debt (${money(balance)}).`;
  return "";
}

// Cómo quedaría la deuda al guardar lo que se está escribiendo, o null si todavía no es un importe válido.
export function balanceAfter(balance, amountText, kind) {
  const amount = toCents(parseAmount(amountText));
  const after = toCents(balance) + (kind === "pago" ? -amount : amount);
  return amount > 0 && after >= 0 ? after / 100 : null;
}

// Suma días a una fecha "YYYY-MM-DD" y devuelve "YYYY-MM-DD".
export function addDays(ymd, days) {
  const d = new Date(`${ymd}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Number(days));
  return d.toISOString().slice(0, 10);
}

// "Jueves, 24 de diciembre", en hora de Panamá.
export function longToday(locale = "es-PA") {
  const text = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "America/Panama" }).format(new Date());
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// "Today", "Yesterday" o "14 JUL".
export function relativeDay(timestamp, today = todayPanama(), locale = "en-GB") {
  const day = dateInPanama(timestamp);
  if (day === today) return "Today";
  if (day === addDays(today, -1)) return "Yesterday";
  return shortDate(timestamp, locale);
}

// Historial de UN cliente, del más nuevo al más viejo, con el estado de cada fiado:
//   Paid (ya cubierto) | Pending (debe, aún a tiempo) | Overdue (debe y ya venció)
// Los pagos se muestran como "Paid". Usa la misma regla: los pagos cubren primero lo más viejo.
export function annotateEntries(entries, today = todayPanama()) {
  const status = new Map();
  for (const { entry: e, remaining } of allocatePayments(entries)) {
    status.set(e.id, remaining === 0 ? "Paid" : e.due_date && e.due_date < today ? "Overdue" : "Pending");
  }
  return [...entries].sort(byDate).reverse().map((e) => ({ ...e, status: e.kind === "pago" ? "Paid" : status.get(e.id) }));
}

// Resumen de todo el negocio (lo usan Credit, Dashboard y Reports).
//   clients = lista con balance/status ya calculados | entries = todos los movimientos
export function summarize(clients, entries, today = todayPanama()) {
  return {
    outstanding: clients.reduce((s, c) => s + toCents(c.balance), 0) / 100,
    overdue: clients.reduce((s, c) => s + toCents(c.overdue), 0) / 100, // parte de "outstanding" cuya fecha ya pasó
    customersWithDebt: clients.filter((c) => c.balance > 0).length,
    overdueCustomers: clients.filter((c) => c.status === "Overdue").length,
    paymentsToday:
      entries
        .filter((e) => e.kind === "pago" && dateInPanama(e.created_at) === today)
        .reduce((s, e) => s + toCents(e.amount), 0) / 100,
  };
}

// Lo que reciben los widgets de Android: totales y recuentos del negocio, en céntimos. Nunca nombres.
// Con un solo cliente atrasado, el total vencido es lo que debe esa persona, aunque no se diga quién: por eso se pueden ocultar.
// day = el día en que se calcularon esos clientes, no el de publicarlos: lo de ayer sigue siendo de ayer.
export function widgetTotals(clients, entries, day) {
  const sum = (list, value) => list.reduce((s, item) => s + toCents(value(item)), 0);
  const due = clients.filter((c) => c.dueToday > 0);
  const moves = entries.filter((e) => dateInPanama(e.created_at) === day);
  return {
    outstanding: sum(clients, (c) => c.balance),
    overdue: sum(clients, (c) => c.overdue),
    day,
    lateCount: clients.filter((c) => c.overdue > 0).length,
    dueToday: sum(due, (c) => c.dueToday),
    dueTodayCount: due.length,
    collected: sum(moves.filter((e) => e.kind === "pago"), (e) => e.amount),
    issued: sum(moves.filter((e) => e.kind === "fiado"), (e) => e.amount),
  };
}

// "14 JUL" a partir de una fecha-hora de la base de datos (hora de Panamá).
export function shortDate(timestamp, locale = "en-GB") {
  return dayMonth(new Date(timestamp), locale, "America/Panama");
}

// "24 OCT" a partir de una fecha sin hora ("2026-10-24"), como la fecha límite de un fiado.
export function shortYmd(ymd, locale = "en-GB") {
  return dayMonth(new Date(`${ymd}T00:00:00Z`), locale, "UTC");
}

// Qué porcentaje del límite se ha usado (0 a 100). Se calcula con centavos para no fallar con decimales.
export function percentUsed(balance, limit) {
  const b = toCents(balance);
  const l = toCents(limit);
  if (b <= 0) return 0;
  if (l <= 0) return 100;
  return Math.min(100, Math.round((b * 100) / l));
}
// Cuándo toca cobrarle a cada quien, en el orden en que se muestran.
const COLLECT_GROUPS = [
  { key: "late", title: "Behind on payment", has: (c) => c.overdue > 0 },
  { key: "today", title: "Due today", has: (c) => c.dueToday > 0 },
  { key: "week", title: "Next 7 days", has: (c) => c.daysToDue !== null && c.daysToDue <= 7 },
  { key: "later", title: "Further ahead", has: () => true },
];
const groupOf = (client) => COLLECT_GROUPS.findIndex((g) => g.has(client));

// Clientes que deben: primero los atrasados, luego lo que vence hoy, lo más próximo y el resto. En cada grupo, la mayor deuda delante.
export function rankDebtors(clients) {
  const group = new Map(clients.map((c) => [c, groupOf(c)]));
  return clients
    .filter((c) => c.balance > 0)
    .sort((a, b) => group.get(a) - group.get(b) || (group.get(a) === 2 ? a.daysToDue - b.daysToDue : 0) || b.balance - a.balance);
}

// Los mismos clientes, repartidos en grupos para el panel: unos pocos de cada uno, para que los atrasados no tapen lo que vence hoy.
export function collectGroups(debtors) {
  const groups = COLLECT_GROUPS
    .map((g, i) => ({ key: g.key, title: g.title, all: debtors.filter((c) => groupOf(c) === i) }))
    .filter((g) => g.all.length > 0);
  const max = groups.length === 1 ? 5 : 3;
  return groups.map(({ all, ...g }) => ({ ...g, count: all.length, clients: all.slice(0, max) }));
}

// Solo se dice que hoy toca cobrar si hay alguien atrasado o que vence hoy.
export const collectTitle = (groups) => (groups.some((g) => g.key === "late" || g.key === "today") ? "Collect today" : "Who to collect");

// "Abriste WhatsApp hace 3 días". La app sabe que se abrió, no que el mensaje se envió. "" si no consta.
export function reminderLabel(openedAt, t, today = todayPanama()) {
  if (!openedAt) return "";
  const days = Math.max(0, daysBetween(dateInPanama(openedAt), today));
  if (days === 0) return t("You opened WhatsApp today");
  return days === 1 ? t("You opened WhatsApp yesterday") : t("You opened WhatsApp {days} days ago", { days });
}

// ¿Es este el cliente que se busca? Por nombre o por teléfono, sin importar tildes ni guiones.
const plain = (text) => String(text ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function matchesClient(client, search) {
  const q = plain(search);
  const digits = q.replace(/\D/g, "");
  return !q || plain(client.name).includes(q) || (digits !== "" && (client.phone || "").replace(/\D/g, "").includes(digits));
}

// Al crear un cliente: ¿ya hay alguien con ese teléfono o con ese nombre? Solo para avisar: dos personas pueden llamarse igual.
const sameName = (text) => plain(text).replace(/\s+/g, " ");
const localPhone = (phone) => String(phone ?? "").replace(/\D/g, "").slice(-8); // con o sin el 507 delante
export function findTwin(clients, { name, phone }) {
  const digits = localPhone(phone);
  return (digits.length >= 7 && clients.find((c) => localPhone(c.phone) === digits)) || clients.find((c) => sameName(c.name) === sameName(name)) || null;
}

// ¿Al producto le queda poco (o nada)? Stock igual o menor que su mínimo.
export function isLowStock(product) {
  return Number(product.stock) <= Number(product.min_stock);
}

// "Graciela Moreno" -> "Graciela"
export function firstName(fullName) {
  return (fullName || "").trim().split(/\s+/)[0] || "";
}

// Descripciones que escribe la propia app (se guardan en inglés). Las que escribió la persona no se traducen:
// un fiado de "Rice" debe seguir diciendo "Rice".
const APP_DESCRIPTIONS = new Set(["Payment in full", "Partial payment", "Marked as paid", "Payment", "Credit sale"]);
export function describeEntry(entry, t) {
  const text = entry.description || (entry.kind === "pago" ? "Payment" : "Credit sale");
  return APP_DESCRIPTIONS.has(text) ? t(text) : text;
}

// El importe no se parte en dos líneas: "B/." no se queda separado de la cifra.
const whole = (value) => money(value).replace(" ", "\u00a0");

// Cuándo vence lo que debe un cliente, con su plural.
const dueToday = (client, t) => t("{amount} due today", { amount: whole(client.dueToday) });
// Un atrasado que además tiene algo que vence hoy: va aparte, porque eso todavía no está vencido. "" si no hay nada.
export const alsoDueToday = (client, t) => (client.overdue > 0 && client.dueToday > 0 ? dueToday(client, t) : "");

// `short`: en una lista que ya se titula «Atrasados» basta «38 días · B/. 73.70», que cabe en un renglón del teléfono.
export function pendingFor(client, t, short = false) {
  if (client.overdue > 0) {
    const text = short ? ["1 day · {amount}", "{days} days · {amount}"] : ["1 day late · {amount}", "{days} days late · {amount}"];
    return t(text[client.daysOverdue === 1 ? 0 : 1], { days: client.daysOverdue, amount: whole(client.overdue) });
  }
  if (client.dueToday > 0) return client.dueToday < client.balance ? dueToday(client, t) : t("Due today");
  if (client.daysToDue === 1) return t("Due tomorrow");
  if (client.daysToDue > 1) return t("Due in {days} days", { days: client.daysToDue });
  if (!(client.daysPending > 0)) return t("Pending since today");
  return t(client.daysPending === 1 ? "Pending for 1 day" : "Pending for {days} days", { days: client.daysPending });
}
