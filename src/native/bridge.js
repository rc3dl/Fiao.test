// Puente con la parte de la app escrita en Kotlin (android/app/src/main/java/com/fiao/panama/puente/FiaoPlugin.kt).
// Aquí solo se piden cosas del teléfono: nunca pasan tokens, nombres de clientes ni operaciones.
// La única excepción es shareFile: un archivo que la persona pidió guardar o compartir. En la web no hace nada.
import { registerPlugin } from "@capacitor/core";
import { IS_NATIVE } from "@/native/useIsNative";

/** @type {any} */
const Fiao = IS_NATIVE ? registerPlugin("Fiao") : null;
const quiet = (call) => call?.catch((error) => console.error("Native bridge:", error));

// La primera pantalla ya está pintada: Android quita el logo de arranque.
export const appReady = () => quiet(Fiao?.appReady());

// Tema elegido: Android pinta con él lo que asoma detrás de la página.
export const setNativeTheme = (dark) => quiet(Fiao?.setTheme({ dark }));

// Vibración corta al quedar guardado un movimiento.
export const confirmHaptic = () => quiet(Fiao?.confirmHaptic());

// Totales y recuentos para los widgets, en céntimos (widgetTotals en src/lib/credit.js). Se llama cuando la app ya sabe la cifra nueva.
export const publishSummary = (summary) => quiet(Fiao?.publishSummary(summary));
export const clearSummary = () => quiet(Fiao?.clearSummary());

// Pide a Android que ponga el widget en la pantalla de inicio. false: ese lanzador no lo permite desde una app.
export const addWidget = async () => (await Fiao.addWidget()).supported;

// Pantalla nativa que descarga, comprueba e instala una versión nueva.
export const openUpdate = (release) => Fiao.openUpdate(release);

// Entrega un archivo al menú "Compartir" de Android: el WebView no sabe descargar lo que se crea en la página.
export async function shareFile(blob, name) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  await Fiao.shareFile({ name, mime: blob.type, data: btoa(binary) });
}
