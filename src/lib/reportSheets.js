// Las hojas de Excel del informe. tables sale de reportTables (reports.js).
import { dateCell, S } from "./xlsxWriter.js";

const amount = (n) => (n === null ? null : { v: Math.round(Number(n) * 100) / 100, s: S.money });
const head = (titles) => titles.map((v) => ({ v, s: S.head }));

export function reportSheets(tables) {
  const { text } = tables;
  return [
    {
      name: text.summary,
      rows: [
        [{ v: `FIA'O - ${text.title}`, s: S.title }],
        ...(tables.store ? [[{ v: tables.store, s: S.bold }]] : []),
        [],
        [text.period, tables.period],
        ...tables.info,
        [],
        [{ v: tables.owedTitle, s: S.bold }, amount(tables.owed)],
        [text.onTime, amount(tables.onTime)],
        [text.overdue, amount(tables.overdue)],
        [],
        [{ v: text.inPeriod, s: S.bold }],
        [text.collected, amount(tables.collected)],
        [text.issued, amount(tables.issued)],
        [text.count, tables.customers],
      ],
    },
    {
      name: text.debtors,
      table: true,
      rows: [head(text.debtorHeads), ...tables.debtors.map((d) => [d.name, amount(d.overdue), amount(d.balance)])],
    },
    {
      name: text.movements,
      table: true,
      landscape: true,
      rows: [
        head(text.heads),
        ...tables.rows.map((r) => [dateCell(r.date, tables.locale), r.name, r.type, r.description, amount(r.credit), amount(r.payment), dateCell(r.due, tables.locale), r.status]),
      ],
    },
  ];
}
