// "Guardar mi libreta": toda la cuenta en hojas de Excel, para leerla y conservarla. No es un archivo para restaurar.
import { allocatePayments, annotateEntries, dateInPanama, describeEntry } from "./credit.js";
import { ES_DESCRIPTIONS } from "./reports.js";
import { dateCell, S } from "./xlsxWriter.js";

const toCents = (n) => Math.round(Number(n || 0) * 100);
export const INCOMPLETE = "The notebook could not be read complete, so no file was created. Try again.";
export const MISMATCH = "The accounts don't add up, so no file was created. Write to us from Contact.";

const TEXTS = {
  es: {
    title: "FIA'O - Mi libreta", store: "Negocio", made: "Copia creada", owed: "Te deben", overdue: "De eso, vencido",
    customers: "Clientes", archived: "Clientes archivados", entries: "Movimientos", products: "Productos activos",
    note: "Esta copia es para leer y conservar. No sirve para volver a cargar la cuenta en FIA'O. No incluye lo que un teléfono tenga sin enviar.", summary: "Resumen",
    clientHeads: ["Cliente", "Teléfono", "Debe", "Vencido", "Vence primero", "Límite propio", "Archivado"],
    entryHeads: ["Fecha", "Cliente", "Teléfono", "Tipo", "Descripción", "Fiado", "Pago", "Vence", "Estado"],
    productHeads: ["Producto", "Categoría", "Precio", "Se vende por", "Existencias", "Avisar con"],
    yes: "Sí", fiado: "Fiado", pago: "Pago", status: { Paid: "Pagado", Pending: "Pendiente", Overdue: "Vencido" },
  },
  en: {
    title: "FIA'O - My notebook", store: "Business", made: "Copy created", owed: "They owe you", overdue: "Of that, overdue",
    customers: "Customers", archived: "Archived customers", entries: "Entries", products: "Active products",
    note: "This copy is for reading and keeping. It can't be used to load the account into FIA'O again. It leaves out anything a phone has not sent yet.", summary: "Summary",
    clientHeads: ["Customer", "Phone", "Owes", "Overdue", "First due date", "Own limit", "Archived"],
    entryHeads: ["Date", "Customer", "Phone", "Type", "Description", "Credit", "Payment", "Due", "Status"],
    productHeads: ["Product", "Category", "Price", "Sold by", "Stock", "Alert at"],
    yes: "Yes", fiado: "Credit", pago: "Payment", status: { Paid: "Paid", Pending: "Pending", Overdue: "Overdue" },
  },
};

// Devuelve { sheets, total, today }. Si hay un movimiento sin cliente o las deudas no salen de los movimientos, no hay archivo.
export function notebookSheets({ clients, archived, entries, products, store = "", language = "es", now = new Date(), t = (label) => label }) {
  const text = TEXTS[language === "en" ? "en" : "es"];
  const today = dateInPanama(now);
  const people = [...clients, ...archived].sort((a, b) => String(a.name).localeCompare(String(b.name), "es"));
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
  const who = new Map(people.map((c) => [c.id, c])); // con teléfono: dos clientes pueden llamarse igual
  const firstDue = (list) => allocatePayments(list).filter((f) => f.remaining > 0 && f.entry.due_date).map((f) => f.entry.due_date).sort()[0];
  const describe = (e) => describeEntry(e, (label) => (language === "en" ? label : ES_DESCRIPTIONS[label] || label));
  const status = new Map([...byClient.values()].flatMap((list) => annotateEntries(list, today)).map((e) => [e.id, e.status]));
  const made = new Intl.DateTimeFormat(language === "en" ? "en-GB" : "es-PA", { dateStyle: "long", timeStyle: "short", timeZone: "America/Panama" }).format(now);

  const sheets = [
    {
      name: text.summary,
      rows: [
        [{ v: text.title, s: S.title }],
        [],
        [text.store, store],
        [text.made, made],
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
        head(text.clientHeads),
        ...people.map((c) => [
          c.name, c.phone, amount(c.balance), amount(c.overdue), dateCell(firstDue(byClient.get(c.id))),
          c.credit_limit === null || c.credit_limit === undefined ? null : amount(c.credit_limit), c.archived ? text.yes : null,
        ]),
      ],
    },
    {
      name: text.entries,
      table: true,
      rows: [
        head(text.entryHeads),
        ...[...entries].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at)).map((e) => {
          const paid = e.kind === "pago";
          return [
            dateCell(dateInPanama(e.created_at)), who.get(e.client_id).name, who.get(e.client_id).phone, paid ? text.pago : text.fiado, describe(e),
            paid ? null : amount(e.amount), paid ? amount(e.amount) : null, paid ? null : dateCell(e.due_date), paid ? null : text.status[status.get(e.id)],
          ];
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
