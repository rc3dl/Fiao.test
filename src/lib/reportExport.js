// Descargar el reporte como Excel o como PDF, todo dentro del navegador (gratis, sin servidor).
import { reportSheets } from "@/lib/reportSheets";
import { withBase } from "@/lib/withBase";
import { buildXlsx } from "@/lib/xlsxWriter";

const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// -------------------------------------------------------------------- Excel
// save: cómo se entrega el archivo. En la web se descarga; en Android, Informes pasa el menú "Compartir".
export function exportExcel(tables, filename, save = downloadBlob) {
  return save(new Blob([buildXlsx(reportSheets(tables))], { type: XLSX }), filename);
}

// "Guardar mi libreta": sheets sale de notebookSheets (notebook.js).
export async function exportNotebook(sheets, filename, /** @type {(blob: Blob, name: string) => any} */ save = downloadBlob) {
  await save(new Blob([buildXlsx(sheets)], { type: XLSX }), filename);
}

// El logo se dibuja a partir del mismo archivo que usa la app. Si no carga, el informe sale con el nombre escrito.
async function loadLogo() {
  try {
    const image = new Image();
    image.src = withBase("/fiao-logo.svg");
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 621;
    canvas.height = 180;
    canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/png");
  } catch {
    return null;
  }
}

export async function exportPdf(tables, filename, save = downloadBlob) {
  // Se cargan solo cuando se pulsa el botón
  const [{ jsPDF }, { drawReportPdf }] = await Promise.all([import("jspdf"), import("@/lib/reportPdf")]);
  const doc = new jsPDF({ unit: "pt", format: "letter" }); // carta: el papel de uso común en Panamá
  drawReportPdf(doc, tables, await loadLogo());
  await save(doc.output("blob"), filename);
}
