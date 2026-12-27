// Actualizaciones de la app Android: consulta la última versión publicada y abre la pantalla nativa que la descarga,
// la comprueba y la instala (android/.../actualizar). Android siempre pide confirmación a la persona.
// La versión nueva debe estar firmada con la misma llave y tener un número de versión mayor: así se actualiza
// sin desinstalar y se conservan los datos.
import { App } from "@capacitor/app";
import { fetchLatestAndroidRelease } from "@/api/releasesApi";
import { UPDATES_URL, SUPABASE_URL } from "@/lib/env";
import { isTrustedReleaseUrl } from "@/lib/trustedReleaseUrl";
import { compareReleases } from "@/lib/versions";
import { openUpdate } from "@/native/bridge";
import { releaseNotes } from "@/native/releaseNotes";

const EVERY_MS = 6 * 60 * 60 * 1000;

const INITIAL = { status: "idle", installed: null, latest: null, mandatory: false, checkedAt: null, downloadError: null };
let state = INITIAL;
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn());
};
export const subscribeUpdate = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getUpdateState = () => state;

async function fetchLatest() {
  if (UPDATES_URL) {
    const response = await fetch(`${UPDATES_URL}/api/version`, { cache: "no-store" });
    if (!response.ok) throw new Error("updates");
    return (await response.json()).latest ?? null;
  }
  return fetchLatestAndroidRelease();
}

// Busca una versión nueva. Con force = false no repite la consulta si se hizo hace poco.
export async function checkForUpdate({ force = false } = {}) {
  if (state.status === "checking") return state;
  if (!force && state.checkedAt && Date.now() - state.checkedAt < EVERY_MS) return state;
  set({ status: "checking" });
  try {
    const info = await App.getInfo(); // { version: "1.0.0", build: "10000" }
    const installed = { name: info.version, code: info.build };
    const latest = await fetchLatest();
    const { available, mandatory } = compareReleases(installed, latest);
    set({ status: available ? "available" : "uptodate", installed, latest, mandatory, checkedAt: Date.now() });
  } catch {
    set({ status: "error", checkedAt: Date.now() });
  }
  return state;
}

export async function downloadUpdate(language) {
  const { latest, mandatory } = state;
  if (!latest?.apk_url) return;
  try {
    if (!isTrustedReleaseUrl(latest.apk_url, SUPABASE_URL)) throw new Error("Untrusted APK address");
    await openUpdate({
      url: latest.apk_url,
      versionName: latest.version_name,
      versionCode: Number(latest.version_code),
      notes: releaseNotes(latest, language),
      mandatory,
      language,
      dark: document.documentElement.classList.contains("dark"),
    });
    set({ downloadError: null });
  } catch (error) {
    console.error("Could not open the update:", error);
    set({ downloadError: "untrusted-apk-url" });
  }
}
