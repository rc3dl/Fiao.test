// "Guardar mi libreta": toda la cuenta en hojas de Excel, para leerla y conservarla. No es un archivo para restaurar.
import { allocatePayments, annotateEntries, dateInPanama, describeEntry } from "./credit.js";
import { CHINESE_DESCRIPTIONS, distinctNames, ES_DESCRIPTIONS, MISMATCH } from "./reports.js";
import { dateCell, S } from "./xlsxWriter.js";

const toCents = (n) => Math.round(Number(n || 0) * 100);
export const INCOMPLETE = "The notebook could not be read complete, so no file was created. Try again.";
export { MISMATCH };

export function notebookFileName(language, today) {
  if (language === "zh-Hans") return `FIAO-账本-${today}.xlsx`;
  if (language === "zh-Hant-TW") return `FIAO-帳本-${today}.xlsx`;
  if (language === "en") return `fiao-notebook-${today}.xlsx`;
  return `fiao-libreta-${today}.xlsx`;
}

const TEXTS = {
  es: {
    title: "FIA'O - Mi libreta", store: "Negocio", made: "Copia creada", owed: "Te deben", overdue: "De eso, vencido",
    readAt: "Datos recibidos del servidor", unsent: "Cambios de este teléfono sin confirmar (incluidos)", rejected: "Cambios rechazados (no incluidos)",
    customers: "Clientes", archived: "Clientes archivados", entries: "Movimientos", products: "Productos activos",
    note: "Esta copia es para leer y conservar. No sirve para volver a cargar la cuenta en FIA'O. Puede faltar lo que otro teléfono tenga sin enviar.", summary: "Resumen",
    clientHeads: ["Cliente", "Teléfono", "Debe", "Vencido", "Vence primero", "Límite propio", "Archivado"],
    entryHeads: ["Fecha", "Cliente", "Teléfono", "Tipo", "Descripción", "Fiado", "Pago", "Vence", "Estado"],
    productHeads: ["Producto", "Categoría", "Precio", "Se vende por", "Existencias", "Avisar con"],
    yes: "Sí", fiado: "Fiado", pago: "Pago", status: { Paid: "Pagado", Pending: "Pendiente", Overdue: "Vencido" },
  },
  en: {
    title: "FIA'O - My notebook", store: "Business", made: "Copy created", owed: "They owe you", overdue: "Of that, overdue",
    readAt: "Data received from the server", unsent: "Changes on this phone not confirmed yet (included)", rejected: "Rejected changes (not included)",
    customers: "Customers", archived: "Archived customers", entries: "Entries", products: "Active products",
    note: "This copy is for reading and keeping. It can't be used to load the account into FIA'O again. Anything another phone has not sent yet may be missing.", summary: "Summary",
    clientHeads: ["Customer", "Phone", "Owes", "Overdue", "First due date", "Own limit", "Archived"],
    entryHeads: ["Date", "Customer", "Phone", "Type", "Description", "Credit", "Payment", "Due", "Status"],
    productHeads: ["Product", "Category", "Price", "Sold by", "Stock", "Alert at"],
    yes: "Yes", fiado: "Credit", pago: "Payment", status: { Paid: "Paid", Pending: "Pending", Overdue: "Overdue" },
  },
  "zh-Hans": {
    title: "FIA'O - 我的账本", store: "店铺", made: "文件生成时间", owed: "待收欠款", overdue: "其中已逾期",
    readAt: "从服务器读取的数据", unsent: "本设备尚未确认的更改（已计入）", rejected: "已被拒绝的更改（未计入）",
    customers: "客户", archived: "已归档客户", entries: "交易记录", products: "在售商品",
    note: "此文件仅供查看和保存，不能重新导入 FIA'O 作为账户数据。如果其他手机上仍有尚未发送的更改，这些内容可能不会包含在文件中。", summary: "汇总",
    clientHeads: ["客户", "电话号码", "欠款余额", "逾期金额", "最早到期日", "客户专属额度", "已归档"],
    entryHeads: ["日期", "客户", "电话号码", "类型", "说明", "赊账金额", "收款金额", "到期日", "状态"],
    productHeads: ["商品", "类别", "售价", "计量单位", "库存数量", "库存提醒阈值"],
    yes: "是", fiado: "赊账", pago: "收款", status: { Paid: "已付清", Pending: "待收款", Overdue: "已逾期" },
  },
  "zh-Hant-TW": {
    title: "FIA'O - 我的帳本", store: "店鋪", made: "檔案產生時間", owed: "待收欠款", overdue: "其中已逾期",
    readAt: "從伺服器讀取的資料", unsent: "本裝置尚未確認的變更（已計入）", rejected: "已遭拒絕的變更（未計入）",
    customers: "客戶", archived: "已封存客戶", entries: "交易紀錄", products: "在售商品",
    note: "此檔案僅供檢視與保存，不能重新匯入 FIA'O 作為帳戶資料。如果其他手機上仍有尚未傳送的變更，這些內容可能不會包含在檔案中。", summary: "彙總",
    clientHeads: ["客戶", "電話號碼", "欠款餘額", "逾期金額", "最早到期日", "客戶專屬額度", "已封存"],
    entryHeads: ["日期", "客戶", "電話號碼", "類型", "說明", "賒帳金額", "收款金額", "到期日", "狀態"],
    productHeads: ["商品", "類別", "售價", "計量單位", "庫存數量", "庫存提醒門檻"],
    yes: "是", fiado: "賒帳", pago: "收款", status: { Paid: "已付清", Pending: "待收款", Overdue: "已逾期" },
  },
};

// sync: solo en Android, de dónde salen los datos (notebookApi.js).
// phones: false deja fuera los teléfonos en todas las hojas.
// Devuelve { sheets, total, today }. Si hay un movimiento sin cliente o las deudas no salen de los movimientos, no hay archivo.
export function notebookSheets({ clients, archived, entries, products, phones = true, sync = null, store = "", language = "es", now = new Date(), t = (label) => label }) {
  const text = TEXTS[language] || TEXTS.es;
  const today = dateInPanama(now);
  const sortLocale = ({ es: "es-PA", en: "en-GB", "zh-Hans": "zh-CN", "zh-Hant-TW": "zh-TW" })[language] || "es-PA";
  const people = [...clients, ...archived].sort((a, b) => String(a.name).localeCompare(String(b.name), sortLocale) || String(a.id).localeCompare(String(b.id)));
  const byClient = new Map(people.map((c) => [c.id, []]));
  for (const e of entries) {
    if (!byClient.has(e.client_id)) throw new Error(INCOMPLETE);
    byClient.get(e.client_id).push(e);
  }
  const net = entries.reduce((sum, e) => sum + (e.kind === "pago" ? -1 : 1) * toCents(e.amount), 0);
  const owed = people.reduce((sum, c) => sum + toCents(c.balance), 0);
  if (net !== owed) throw new Error(MISMATCH);

  const amount = (n) => ({ v: toCents(n) / 100, s: S.money });
  const head = (titles) => titles.map((v) => ({ v, s: S.head }));
  const names = distinctNames(people, sortLocale);
  const phoneOf = new Map(people.map((c) => [c.id, c.phone]));
  const without = (row, column) => (phones ? row : row.filter((_, i) => i !== column)); // quita la columna del teléfono
  const firstDue = (list) => allocatePayments(list).filter((f) => f.remaining > 0 && f.entry.due_date).map((f) => f.entry.due_date).sort()[0];
  const describe = (e) => describeEntry(e, (label) => CHINESE_DESCRIPTIONS[language]?.[label] || (language === "es" ? ES_DESCRIPTIONS[label] || label : label));
  const status = new Map([...byClient.values()].flatMap((list) => annotateEntries(list, today)).map((e) => [e.id, e.status]));
  const clock = new Intl.DateTimeFormat(({ es: "es-PA", en: "en-GB", "zh-Hans": "zh-CN", "zh-Hant-TW": "zh-TW" })[language] || "es-PA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Panama" });
  const origin = [
    sync?.readAt && [text.readAt, clock.format(new Date(sync.readAt))],
    sync?.unsent > 0 && [text.unsent, sync.unsent],
    sync?.rejected > 0 && [text.rejected, sync.rejected],
  ].filter(Boolean);

  const sheets = [
    {
      name: text.summary,
      rows: [
        [{ v: text.title, s: S.title }],
        [],
        [text.store, store],
        [text.made, clock.format(now)],
        ...origin,
        [],
        [text.owed, amount(owed / 100)],
        [text.overdue, amount(people.reduce((sum, c) => sum + toCents(c.overdue), 0) / 100)],
        [text.customers, clients.length],
        [text.archived, archived.length],
        [text.entries, entries.length],
        [text.products, products.length],
        [],
        [text.note],
      ],
    },
    {
      name: text.customers,
      table: true,
      rows: [
        head(without(text.clientHeads, 1)),
        ...people.map((c) => without([
          names.get(c.id), c.phone, amount(c.balance), amount(c.overdue), dateCell(firstDue(byClient.get(c.id)), sortLocale),
          c.credit_limit === null || c.credit_limit === undefined ? null : amount(c.credit_limit), c.archived ? text.yes : null,
        ], 1)),
      ],
    },
    {
      name: text.entries,
      table: true,
      rows: [
        head(without(text.entryHeads, 2)),
        ...[...entries].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map((e) => {
          const paid = e.kind === "pago";
          return without([
            dateCell(dateInPanama(e.created_at), sortLocale), names.get(e.client_id), phoneOf.get(e.client_id), paid ? text.pago : text.fiado, describe(e),
            paid ? null : amount(e.amount), paid ? amount(e.amount) : null, paid ? null : dateCell(e.due_date, sortLocale), paid ? null : text.status[status.get(e.id)],
          ], 2);
        }),
      ],
    },
    {
      name: text.products,
      table: true,
      rows: [head(text.productHeads), ...products.map((p) => [p.name, p.category && t(p.category), amount(p.price), t(p.unit), Number(p.stock), Number(p.min_stock)])],
    },
  ];
  return { sheets, total: owed / 100, today };
}
