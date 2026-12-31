// Todos los cálculos de la pantalla Reports. Aquí no hay pantalla: solo reglas y números,
// así se pueden probar aparte y se usan igual para la vista, el Excel y el PDF.
import { addDays, allocatePayments, annotateEntries, dateInPanama, describeEntry, rankDebtors, shortYmd, todayPanama } from "./credit.js";
import { LANGUAGE_METADATA } from "./languageMetadata.js";

const toCents = (n) => Math.round(Number(n || 0) * 100);

export function daysBetween(fromYmd, toYmd) {
  return Math.round((Date.parse(`${toYmd}T00:00:00Z`) - Date.parse(`${fromYmd}T00:00:00Z`)) / 86400000);
}
export const startOfMonth = (ymd) => `${ymd.slice(0, 7)}-01`;
export function endOfMonth(ymd) {
  const [y, m] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
}

// ---------------------------------------------------------------------------
// Períodos
// ---------------------------------------------------------------------------
export const PRESETS = [
  { key: "month", label: "This month" },
  { key: "lastMonth", label: "Last month" },
  { key: "last30", label: "Last 30 days" },
  { key: "year", label: "This year" },
];

export function presetRange(key, today = todayPanama()) {
  switch (key) {
    case "lastMonth": {
      const to = addDays(startOfMonth(today), -1);
      return { from: startOfMonth(to), to };
    }
    case "last30":
      return { from: addDays(today, -29), to: today };
    case "year":
      return { from: `${today.slice(0, 4)}-01-01`, to: today };
    default:
      return { from: startOfMonth(today), to: today };
  }
}

// El período anterior, del mismo largo, justo antes del actual.
export function previousRange(from, to) {
  const length = daysBetween(from, to) + 1;
  const prevTo = addDays(from, -1);
  return { from: addDays(prevTo, -(length - 1)), to: prevTo };
}

const inRange = (ymd, from, to) => ymd >= from && ymd <= to;

// Divide el período en semanas (o en meses si es muy largo) para el gráfico.
export function buildBuckets(from, to, locale = "en-GB") {
  const buckets = [];
  if (daysBetween(from, to) + 1 <= 84) {
    for (let start = from; start <= to; start = addDays(start, 7)) {
      const end = addDays(start, 6) > to ? to : addDays(start, 6);
      buckets.push({ label: shortYmd(start, locale), start, end });
    }
  } else {
    let cursor = startOfMonth(from);
    while (cursor <= to) {
      const monthEnd = endOfMonth(cursor);
      buckets.push({
        label: new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit", timeZone: "UTC" })
          .format(new Date(`${cursor}T00:00:00Z`))
          .toUpperCase()
          .replace(/\s+DE\s+/g, " "),
        start: cursor < from ? from : cursor,
        end: monthEnd > to ? to : monthEnd,
      });
      cursor = addDays(monthEnd, 1);
    }
  }
  return buckets;
}

// ---------------------------------------------------------------------------
// Utilidades de números
// ---------------------------------------------------------------------------

// Cambio porcentual entre dos montos. { pct, label } ("+25%", "-10%", "New", "No change").
export function percentChange(current, previous) {
  const c = toCents(current);
  const p = toCents(previous);
  if (p === 0) return c === 0 ? { pct: 0, label: "No change" } : { pct: null, label: "New" };
  const pct = Math.round(((c - p) / p) * 100);
  return { pct, label: pct === 0 ? "0%" : `${pct > 0 ? "+" : ""}${pct}%` };
}

// Reparte 100% entre varios montos sin que la suma se pase ni se quede corta (método del mayor resto).
export function percentages(values) {
  const total = values.reduce((a, b) => a + b, 0);
  if (total <= 0) return values.map(() => 0);
  const raw = values.map((v) => (v / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r - floors[i] })).sort((a, b) => b.frac - a.frac);
  for (let k = 0; k < left; k++) floors[order[k].i] += 1;
  return floors;
}

// Deuda total (en centavos) hasta el final de un día.
function balanceAt(entries, ymd) {
  let cents = 0;
  for (const e of entries) {
    if (dateInPanama(e.created_at) > ymd) continue;
    cents += e.kind === "fiado" ? toCents(e.amount) : -toCents(e.amount);
  }
  return Math.max(0, cents);
}

// ---------------------------------------------------------------------------
// Filtro de clientes: "all" | "status:Overdue" | "client:<id>"
// ---------------------------------------------------------------------------
export function allowedClientIds(clients, filter) {
  if (!filter || filter === "all") return null;
  if (filter.startsWith("status:")) {
    const status = filter.slice(7);
    return new Set(clients.filter((c) => c.status === status).map((c) => c.id));
  }
  if (filter.startsWith("client:")) {
    const id = filter.slice(7);
    return new Set(clients.filter((c) => c.id === id).map((c) => c.id));
  }
  return null;
}

export function filterLabel(clients, filter) {
  if (!filter || filter === "all") return "All customers";
  if (filter.startsWith("status:")) return `Status: ${filter.slice(7)}`;
  const c = clients.find((x) => `client:${x.id}` === filter);
  return c ? c.name : "Customer";
}

export const MISMATCH = "The accounts don't add up, so no file was created. Write to us from Contact.";

// Dos clientes pueden llamarse igual: el segundo sale como "Ana (2)", siempre el mismo en todos los archivos.
// people = todos los clientes de la cuenta, archivados incluidos. Devuelve Map(id -> nombre).
export function distinctNames(people, locale = 'es') {
  const taken = new Set(people.map((c) => c.name));
  const seen = new Set();
  const byName = (a, b) => String(a.name).localeCompare(String(b.name), locale) || String(a.id).localeCompare(String(b.id));
  return new Map([...people].sort(byName).map((c) => {
    let name = c.name;
    if (seen.has(name)) for (let n = 2; taken.has(name); n += 1) name = `${c.name} (${n})`;
    seen.add(name);
    taken.add(name);
    return [c.id, name];
  }));
}

// ---------------------------------------------------------------------------
// El reporte completo
// ---------------------------------------------------------------------------
export function buildReport({ clients, entries, names = {}, from, to, filter = "all", today = todayPanama(), locale = "en-GB" }) {
  const allowed = allowedClientIds(clients, filter);
  const scopedEntries = allowed ? entries.filter((e) => allowed.has(e.client_id)) : entries;
  const scopedClients = allowed ? clients.filter((c) => allowed.has(c.id)) : clients;

  // Estado de cada movimiento y lo que falta por pagar de cada fiado (por cliente)
  const byClient = new Map();
  for (const e of scopedEntries) {
    if (!byClient.has(e.client_id)) byClient.set(e.client_id, []);
    byClient.get(e.client_id).push(e);
  }
  const remaining = new Map();
  const status = new Map();
  for (const list of byClient.values()) {
    for (const { entry, remaining: rem } of allocatePayments(list)) remaining.set(entry.id, rem);
    for (const row of annotateEntries(list, today)) status.set(row.id, row.status);
  }

  const day = new Map(scopedEntries.map((e) => [e.id, dateInPanama(e.created_at)]));
  const prev = previousRange(from, to);
  const payments = scopedEntries.filter((e) => e.kind === "pago");
  const fiados = scopedEntries.filter((e) => e.kind === "fiado");
  const sum = (list) => list.reduce((s, e) => s + toCents(e.amount), 0);
  const within = (list, a, b) => list.filter((e) => inRange(day.get(e.id), a, b));

  // --- Tarjetas
  const collected = sum(within(payments, from, to));
  const collectedPrev = sum(within(payments, prev.from, prev.to));
  const activeCredit = scopedClients.reduce((s, c) => s + toCents(c.balance), 0);
  const startBalance = balanceAt(scopedEntries, addDays(from, -1));
  const overdueAmount = scopedClients.reduce((s, c) => s + toCents(c.overdue), 0);
  const pending = scopedClients.reduce((s, c) => s + toCents(c.balance) - toCents(c.overdue), 0);
  const newCustomers = scopedClients.filter((c) => c.created_at && inRange(dateInPanama(c.created_at), from, to)).length;

  const cards = {
    activeCredit: activeCredit / 100,
    activeCreditChange: percentChange(activeCredit / 100, startBalance / 100),
    collected: collected / 100,
    collectedChange: percentChange(collected / 100, collectedPrev / 100),
    pending: pending / 100,
    overdueAmount: overdueAmount / 100,
    overdueCustomers: scopedClients.filter((c) => c.status === "Overdue").length,
    customers: scopedClients.length,
    newCustomers,
  };

  // --- Gráfico
  const chart = buildBuckets(from, to, locale).map((b) => {
    const issued = sum(within(fiados, b.start, b.end));
    const received = sum(within(payments, b.start, b.end));
    const overdue = fiados
      .filter((f) => f.due_date && f.due_date < today && inRange(f.due_date, b.start, b.end))
      .reduce((s, f) => s + (remaining.get(f.id) || 0), 0);
    return { label: b.label, issued: issued / 100, received: received / 100, overdue: overdue / 100 };
  });

  // --- Estado de los créditos entregados en el período
  const issuedList = within(fiados, from, to);
  let paid = 0;
  let pendingIssued = 0;
  let overdueIssued = 0;
  for (const f of issuedList) {
    const rem = remaining.get(f.id) || 0;
    paid += toCents(f.amount) - rem;
    if (f.due_date && f.due_date < today) overdueIssued += rem;
    else pendingIssued += rem;
  }
  const pcts = percentages([paid, pendingIssued, overdueIssued]);
  // Lo vencido delante, como en la barra de lo que te deben.
  const breakdown = [
    { key: "Overdue", amount: overdueIssued / 100, pct: pcts[2] },
    { key: "Pending", amount: pendingIssued / 100, pct: pcts[1] },
    { key: "Paid", amount: paid / 100, pct: pcts[0] },
  ];

  // --- Movimientos del período (del más nuevo al más viejo)
  const rows = scopedEntries
    .filter((e) => inRange(day.get(e.id), from, to))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || String(b.id).localeCompare(String(a.id)))
    .map((e) => ({
      id: e.id,
      date: day.get(e.id),
      client_id: e.client_id,
      due_date: e.due_date,
      name: names[e.client_id] || "Client",
      description: e.description || (e.kind === "pago" ? "Payment" : "Credit sale"),
      kind: e.kind,
      amount: Number(e.amount),
      status: status.get(e.id) || "Paid",
    }));

  // Semántica: tarjetas de cartera (activeCredit, pending, overdue*) = saldo ACTUAL a la fecha `asOf`;
  // collected, issued, chart, breakdown y rows = actividad del período seleccionado.
  return { range: { from, to }, asOf: today, cards, chart, breakdown, issued: sum(issuedList) / 100, rows, debtors: rankDebtors(scopedClients), distinct: distinctNames(Object.entries(names).map(([id, name]) => ({ id, name })), locale) };
}

// Páginas de la tabla de movimientos.
export function paginate(rows, page, size = 10) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(Math.max(1, page), pages);
  const startIndex = (current - 1) * size;
  return { items: rows.slice(startIndex, startIndex + size), page: current, pages, total: rows.length, from: rows.length ? startIndex + 1 : 0, to: Math.min(rows.length, startIndex + size) };
}

// Los números de página que se muestran (máximo 5 alrededor de la actual).
export function pageWindow(page, pages, max = 5) {
  const start = Math.max(1, Math.min(page - Math.floor(max / 2), pages - max + 1));
  return Array.from({ length: Math.min(max, pages) }, (_, i) => start + i);
}

// Descripciones fijas que aporta FIA'O. Los textos escritos por el comerciante se conservan tal cual.
export const ES_DESCRIPTIONS = {
  "Payment in full": "Pago total",
  "Partial payment": "Abono parcial",
  "Marked as paid": "Marcado como pagado",
  Payment: "Pago",
  "Credit sale": "Venta fiada",
};

export const CHINESE_DESCRIPTIONS = {
  "zh-Hans": {
    "Payment in full": "全额收款",
    "Partial payment": "部分收款",
    "Marked as paid": "已标记为结清",
    Payment: "收款",
    "Credit sale": "赊账销售",
  },
  "zh-Hant-TW": {
    "Payment in full": "全額收款",
    "Partial payment": "部分收款",
    "Marked as paid": "已標記為結清",
    Payment: "收款",
    "Credit sale": "賒帳銷售",
  },
};

const FILE_TEXTS = {
  es: {
    title: "Informe del negocio", period: "Período", to: "a", customers: "Clientes", made: "Creado", readAt: "Datos al",
    unsent: "Cambios de este teléfono sin confirmar (incluidos)", rejected: "Cambios rechazados (no incluidos)",
    owed: "Te deben al {date}", onTime: "A tiempo", overdue: "Vencido", inPeriod: "En este período", collected: "Cobrado", issued: "Fiado", count: "Clientes en el informe",
    summary: "Resumen", debtors: "Quién te debe", noDebtors: "Nadie te debe.", movements: "Movimientos", noMovements: "No hay movimientos en este período.",
    debtorHeads: ["Cliente", "Vencido", "Debe"], heads: ["Fecha", "Cliente", "Tipo", "Descripción", "Fiado", "Abono", "Vence", "Estado"],
    total: "Total", page: "Página {page} de {pages}", credit: "Fiado", payment: "Abono", status: { Paid: "Pagado", Pending: "Pendiente", Overdue: "Vencido" },
  },
  en: {
    title: "Business report", period: "Period", to: "to", customers: "Customers", made: "Created", readAt: "Data as of",
    unsent: "Changes on this phone not confirmed yet (included)", rejected: "Rejected changes (not included)",
    owed: "They owe you on {date}", onTime: "Not due yet", overdue: "Overdue", inPeriod: "In this period", collected: "Collected", issued: "Credit issued", count: "Customers in the report",
    summary: "Summary", debtors: "Who owes you", noDebtors: "Nobody owes you.", movements: "Transactions", noMovements: "No transactions in this period.",
    debtorHeads: ["Customer", "Overdue", "Owes"], heads: ["Date", "Customer", "Type", "Description", "Credit", "Payment", "Due", "Status"],
    total: "Total", page: "Page {page} of {pages}", credit: "Credit", payment: "Payment", status: { Paid: "Paid", Pending: "Pending", Overdue: "Overdue" },
  },
  "zh-Hans": {
    title: "店铺经营报表", period: "期间", to: "至", customers: "客户", made: "生成时间", readAt: "数据截至",
    unsent: "本设备尚未确认的更改（已计入）", rejected: "已被拒绝的更改（未计入）",
    owed: "截至 {date} 的待收欠款", onTime: "未逾期", overdue: "已逾期", inPeriod: "本期间", collected: "已收款", issued: "赊账", count: "报表中的客户数",
    summary: "汇总", debtors: "欠款客户", noDebtors: "目前没有客户欠款。", movements: "交易明细", noMovements: "此期间没有交易明细。",
    debtorHeads: ["客户", "逾期金额", "欠款金额"], heads: ["日期", "客户", "类型", "说明", "赊账金额", "收款金额", "到期日", "状态"],
    total: "合计", page: "第 {page} 页，共 {pages} 页", credit: "赊账", payment: "收款", status: { Paid: "已付清", Pending: "待收款", Overdue: "已逾期" },
  },
  "zh-Hant-TW": {
    title: "店鋪營運報表", period: "期間", to: "至", customers: "客戶", made: "產生時間", readAt: "資料截至",
    unsent: "本裝置尚未確認的變更（已計入）", rejected: "已遭拒絕的變更（未計入）",
    owed: "截至 {date} 的待收欠款", onTime: "未逾期", overdue: "已逾期", inPeriod: "本期間", collected: "已收款", issued: "賒帳", count: "報表中的客戶數",
    summary: "彙總", debtors: "欠款客戶", noDebtors: "目前沒有客戶欠款。", movements: "交易明細", noMovements: "此期間沒有交易明細。",
    debtorHeads: ["客戶", "逾期金額", "欠款金額"], heads: ["日期", "客戶", "類型", "說明", "賒帳金額", "收款金額", "到期日", "狀態"],
    total: "合計", page: "第 {page} 頁，共 {pages} 頁", credit: "賒帳", payment: "收款", status: { Paid: "已付清", Pending: "待收款", Overdue: "已逾期" },
  },
};

// "2026-12-25" -> "25/12/2026"
export const longYmd = (ymd, locale = "") => {
  const [year, month, day] = ymd.split("-");
  return locale === "zh-CN" || locale === "zh-TW"
    ? `${year}/${month}/${day}`
    : `${day}/${month}/${year}`;
};

// La copia del teléfono se renueva sin refrescar la pantalla: el archivo dice la fecha más antigua, nunca una más nueva que lo que lleva.
export const oldestRead = (...times) => {
  const known = times.filter(Boolean).map((time) => new Date(time).getTime());
  return known.length ? Math.min(...known) : null;
};

// Los datos del reporte listos para Excel o PDF. Si las listas no suman lo mismo que el resumen, no hay archivo.
//   sync = { readAt, unsent, rejected }: de cuándo son los datos y qué le falta confirmar a este teléfono
export function reportTables(report, { filterLabel: customers = "All customers", language = "en", store = "", now = new Date(), sync = null } = {}) {
  const text = FILE_TEXTS[language] || FILE_TEXTS.en;
  const c = report.cards;
  const nameOf = (id, name) => report.distinct.get(id) || name;
  const debtors = report.debtors.map((d) => ({ name: nameOf(d.id, d.name), overdue: d.overdue, balance: d.balance }));
  const rows = report.rows.map((r) => {
    const paid = r.kind === "pago";
    return {
      date: r.date, name: nameOf(r.client_id, r.name), type: paid ? text.payment : text.credit,
      description: describeEntry(r, (label) => CHINESE_DESCRIPTIONS[language]?.[label] || (language === "es" ? ES_DESCRIPTIONS[label] || label : label)),
      credit: paid ? null : r.amount, payment: paid ? r.amount : null,
      due: paid ? null : r.due_date || null, status: paid ? "" : text.status[r.status], overdue: r.status === "Overdue",
    };
  });
  const sum = (list, key) => list.reduce((total, item) => total + toCents(item[key]), 0);
  const same = (list, key, value) => sum(list, key) === toCents(value);
  if (!same(debtors, "balance", c.activeCredit) || !same(debtors, "overdue", c.overdueAmount) || !same(rows, "credit", report.issued) || !same(rows, "payment", c.collected)) {
    throw new Error(MISMATCH);
  }
  const locale = LANGUAGE_METADATA[language]?.locale || LANGUAGE_METADATA.en.locale;
  const clock = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeStyle: "short", timeZone: "America/Panama" });
  // Intl separa la hora con espacios especiales que las letras del PDF no traen
  const when = (value) => clock.format(new Date(value)).replace(/\s/g, " ");
  return {
    text, store, locale, debtors, rows,
    period: `${longYmd(report.range.from, locale)} ${text.to} ${longYmd(report.range.to, locale)}`,
    info: [
      [text.customers, customers],
      [text.made, when(now)],
      sync?.readAt && [text.readAt, when(sync.readAt)],
      sync?.unsent > 0 && [text.unsent, String(sync.unsent)],
      sync?.rejected > 0 && [text.rejected, String(sync.rejected)],
    ].filter(Boolean),
    owedTitle: text.owed.replace("{date}", longYmd(report.asOf, locale)),
    owed: c.activeCredit, onTime: c.pending, overdue: c.overdueAmount, collected: c.collected, issued: report.issued, customers: c.customers,
  };
}
