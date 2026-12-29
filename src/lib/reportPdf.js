// Dibuja el informe en un documento jsPDF (medidas en puntos). tables sale de reportTables (reports.js).
import { money } from "./credit.js";
import { longYmd } from "./reports.js";

const RED = "#B91C1C";
const YELLOW = "#F9D103";
const CREAM = "#FFFBEB";
const LINE = "#E7DFC8";
const INK = "#2D2926";
const MUTED = "#6B625B";
const LEFT = 40;
const LEADING = 1.3;

// Las letras del PDF solo cubren el alfabeto latino. Un nombre en chino o un emoji se dibuja como imagen con las del equipo.
const LATIN = /^[\x20-\x7E\u00A1-\u00FF]*$/;
const SCALE = 4;
let pen = null;
const penFor = (size, bold, locale = "en-GB") => {
  pen ??= document.createElement("canvas").getContext("2d");
  const family = locale === "zh-CN"
    ? '"Noto Sans CJK SC", "Noto Sans SC", "Source Han Sans SC", "Microsoft YaHei", "PingFang SC", sans-serif'
    : locale === "zh-TW"
      ? '"Noto Sans CJK TC", "Noto Sans TC", "Source Han Sans TC", "Microsoft JhengHei", "PingFang TC", sans-serif'
      : "Helvetica, Arial, sans-serif";
  pen.font = `${bold ? "bold " : ""}${size}px ${family}`;
  return pen;
};

const letters = (word) => (typeof Intl.Segmenter === "function" ? Array.from(new Intl.Segmenter().segment(word), (s) => s.segment) : Array.from(word));

export function drawReportPdf(doc, tables, logo = null) {
  const { text } = tables;
  const right = doc.internal.pageSize.getWidth() - LEFT;
  const height = doc.internal.pageSize.getHeight();
  const bottom = height - 56;
  const pictures = new Map(); // el mismo nombre se repite en muchos renglones: su imagen se guarda una vez
  let y = 0;

  const measure = (value, size, bold) => {
    if (!LATIN.test(value)) return penFor(size, bold, tables.locale).measureText(value).width;
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    return doc.getTextWidth(value);
  };
  const write = (value, x, baseline, { size = 9, bold = false, color = INK, align = "left" } = {}) => {
    const line = String(value ?? "").normalize("NFC");
    if (!line) return;
    const width = measure(line, size, bold);
    const start = align === "right" ? x - width : x;
    if (LATIN.test(line)) {
      doc.setTextColor(color);
      doc.text(line, start, baseline);
      return;
    }
    const key = [line, size, bold, color].join("|");
    if (!pictures.has(key)) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(width * SCALE) + SCALE;
      canvas.height = Math.ceil(size * 1.5 * SCALE);
      const context = canvas.getContext("2d");
      context.font = penFor(size * SCALE, bold, tables.locale).font;
      context.fillStyle = color;
      context.fillText(line, 0, size * 1.1 * SCALE);
      pictures.set(key, { data: canvas.toDataURL("image/png"), alias: `t${pictures.size}`, w: canvas.width / SCALE, h: canvas.height / SCALE });
    }
    const picture = pictures.get(key);
    doc.addImage(picture.data, "PNG", start, baseline - size * 1.1, picture.w, picture.h, picture.alias, "FAST");
  };

  // Reparte un texto en renglones. Una palabra que no cabe (o el chino, que no lleva espacios) se corta entre letras.
  const wrap = (value, width, size, bold = false, max = 6) => {
    const lines = [""];
    for (const word of String(value ?? "").normalize("NFC").trim().split(/\s+/)) {
      const joined = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
      if (measure(joined, size, bold) <= width) {
        lines[lines.length - 1] = joined;
        continue;
      }
      if (lines.at(-1)) lines.push("");
      for (const letter of letters(word)) {
        if (lines.at(-1) && measure(lines.at(-1) + letter, size, bold) > width) lines.push("");
        lines[lines.length - 1] += letter;
      }
    }
    if (lines.length <= max) return lines;
    let last = letters(lines[max - 1]);
    while (last.length && measure(`${last.join("")}...`, size, bold) > width) last = last.slice(0, -1);
    return [...lines.slice(0, max - 1), `${last.join("")}...`];
  };

  const room = (needed) => {
    if (y + needed <= bottom) return false;
    doc.addPage();
    y = 48;
    return true;
  };

  // --- Cabecera
  const band = 92;
  doc.setFillColor(RED);
  doc.rect(0, 0, right + LEFT, band, "F");
  if (logo) doc.addImage(logo, "PNG", LEFT, 24, 69, 20, "logo", "FAST");
  else write("FIA'O", LEFT, 42, { size: 20, bold: true, color: "#FFFFFF" });
  write(wrap(tables.store, 250, 13, true, 1)[0], LEFT, 70, { size: 13, bold: true, color: "#FFFFFF" });
  write(text.title, right, 42, { size: 17, bold: true, color: "#FFFFFF", align: "right" });
  write(tables.period, right, 70, { size: 11, color: "#FFFFFF", align: "right" });
  y = band + 22;
  for (const [label, value] of tables.info) {
    const start = LEFT + measure(`${label}: `, 9, false);
    write(`${label}:`, LEFT, y, { color: MUTED });
    for (const line of wrap(value, right - start, 9, false, 2)) {
      write(line, start, y);
      y += 13;
    }
  }

  // --- Lo que te deben hoy | lo que pasó en el período
  y += 6;
  const half = (right - LEFT - 14) / 2;
  const boxes = [
    { x: LEFT, title: tables.owedTitle, big: money(tables.owed), lines: [[text.onTime, money(tables.onTime)], [text.overdue, money(tables.overdue)]] },
    { x: LEFT + half + 14, title: text.inPeriod, lines: [[text.collected, money(tables.collected)], [text.issued, money(tables.issued)], [text.count, String(tables.customers)]] },
  ];
  for (const box of boxes) {
    doc.setFillColor(CREAM);
    doc.setDrawColor(LINE);
    doc.roundedRect(box.x, y, half, 112, 12, 12, "FD");
    write(box.title, box.x + 16, y + 24, { size: 10, bold: true, color: MUTED });
    if (box.big) {
      doc.setFillColor(YELLOW);
      doc.rect(box.x + 14, y + 48, measure(box.big, 22, true) + 4, 8, "F");
      write(box.big, box.x + 16, y + 54, { size: 22, bold: true });
    }
    box.lines.forEach(([label, value], i) => {
      const at = y + (box.big ? 78 : 48) + i * 18;
      write(label, box.x + 16, at, { size: 10 });
      write(value, box.x + half - 16, at, { size: 10, bold: true, color: label === text.overdue && tables.overdue > 0 ? RED : INK, align: "right" });
    });
  }
  y += 112 + 30;

  // --- Tablas: el encabezado se repite en cada página y un renglón nunca se parte entre dos
  const table = ({ title, empty, cols, rows, total }) => {
    const header = () => {
      doc.setFillColor(RED);
      doc.rect(LEFT, y, right - LEFT, 20, "F");
      for (const c of cols) write(c.title, c.align ? c.x + c.w : c.x, y + 13.5, { bold: true, color: "#FFFFFF", align: c.align });
      y += 20;
    };
    const lineOf = 9 * LEADING;
    const cellsOf = (row, bold = false) => cols.map((c, i) => (c.align ? [row.cells[i]] : wrap(row.cells[i], c.w, 9, bold || c.bold))); // un importe no se parte
    const tallOf = (cells) => Math.max(...cells.map((lines) => lines.length)) * lineOf + 8;
    room(40 + (rows.length ? tallOf(cellsOf(rows[0])) : 20)); // el título no se queda solo al pie de la página
    write(title, LEFT, y, { size: 13, bold: true });
    y += 12;
    if (rows.length === 0) {
      write(empty, LEFT, y + 8, { size: 10, color: MUTED });
      y += 38;
      return;
    }
    header();
    const draw = (row, bold = false) => {
      const cells = cellsOf(row, bold);
      const tall = tallOf(cells);
      if (room(tall)) header();
      cells.forEach((lines, i) => {
        const c = cols[i];
        lines.forEach((line, n) => write(line, c.align ? c.x + c.w : c.x, y + 13 + n * lineOf, { bold: bold || c.bold, color: row.colors?.[i], align: c.align }));
      });
      y += tall;
      doc.setDrawColor(LINE);
      doc.setLineWidth(bold ? 0 : 0.6);
      if (!bold) doc.line(LEFT, y, right, y);
    };
    rows.forEach((row) => draw(row));
    draw({ cells: total }, true);
    y += 26;
  };
  const col = (title, from, to, more = {}) => ({ title, x: from, w: to - from, ...more });
  const pad = 8;

  table({
    title: text.debtors, empty: text.noDebtors,
    cols: [
      col(text.debtorHeads[0], LEFT + pad, right - 210),
      col(text.debtorHeads[1], right - 200, right - 105, { align: "right" }),
      col(text.debtorHeads[2], right - 95, right - pad, { align: "right", bold: true }),
    ],
    rows: tables.debtors.map((d) => ({ cells: [d.name, d.overdue > 0 ? money(d.overdue) : "", money(d.balance)], colors: [INK, RED, INK] })),
    total: [text.total, money(tables.overdue), money(tables.owed)],
  });

  const heads = text.heads;
  table({
    title: text.movements, empty: text.noMovements,
    cols: [
      col(heads[0], LEFT + pad, LEFT + 62),
      col(heads[1], LEFT + 70, LEFT + 172),
      col(heads[3], LEFT + 182, LEFT + 304),
      col(heads[7], LEFT + 314, LEFT + 368),
      col(heads[4], right - 163, right - 86, { align: "right", bold: true }),
      col(heads[5], right - 82, right - pad, { align: "right", bold: true }),
    ],
    rows: tables.rows.map((r) => ({
      cells: [
        longYmd(r.date, tables.locale), r.name, r.description,
        r.status, r.credit === null ? "" : money(r.credit), r.payment === null ? "" : money(r.payment),
      ],
      colors: [MUTED, INK, INK, r.overdue ? RED : MUTED, INK, "#166534"],
    })),
    total: [text.total, "", "", "", money(tables.issued), money(tables.collected)],
  });

  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    write([`FIA'O`, tables.period].join(" · "), LEFT, height - 28, { size: 8, color: MUTED });
    write(text.page.replace("{page}", String(p)).replace("{pages}", String(pages)), right, height - 28, { size: 8, color: MUTED, align: "right" });
  }
}
