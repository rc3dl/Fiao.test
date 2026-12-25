
// Integración nativa de Android (Capacitor 8). Solo se carga dentro de la app.
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { supabase } from "@/api/supabaseClient";
import { NATIVE_REDIRECT } from "@/lib/env";
import { withBase } from "@/lib/withBase";
import { isOAuthExpected, OAUTH_STARTED_KEY, parseNativeAuthReturn } from "@/lib/oauthReturn";
import { parseAppLink } from "@/lib/appLink";
import { goTo } from "@/native/goTo";

const authError = (message) =>
  window.dispatchEvent(
    new CustomEvent("fiao:toast", { detail: message })
  );

let lastOAuthUrl = null;

// El proveedor devuelve a la app con tokens o con un código PKCE.
async function finishNativeOAuth(url) {
  if (!url || url === lastOAuthUrl) return;

  const result = parseNativeAuthReturn(url, NATIVE_REDIRECT);

  if (result.kind === "ignore") return;
  if (!isOAuthExpected(localStorage.getItem(OAUTH_STARTED_KEY))) return;
  localStorage.removeItem(OAUTH_STARTED_KEY); // sirve una sola vez

  lastOAuthUrl = url;

  if (result.kind === "error") {
    authError(result.message);
    return;
  }

  try {
    let error = null;

    if (result.kind === "code") {
      ({ error } = await supabase.auth.exchangeCodeForSession(result.code));
    } else {
      ({ error } = await supabase.auth.setSession({
        access_token: result.access_token,
        refresh_token: result.refresh_token,
      }));
    }

    if (error) {
      lastOAuthUrl = null;
      authError(error.message);
      return;
    }

    await Browser.close().catch(() => {});
    window.location.assign(withBase("/dashboard"));
  } catch (error) {
    lastOAuthUrl = null;
    authError(error?.message || "No se pudo completar el inicio de sesión.");
  }
}

// Un enlace que abre la app: una pantalla (widget, accesos del icono) o el retorno del inicio de sesión.
async function openLink(url) {
  const path = parseAppLink(url);
  if (path) goTo(path);
  else await finishNativeOAuth(url);
}

const LAUNCH_KEY = "fiao:launch-link";

export async function initNative() {
  // Registrar primero los enlaces para no perder ninguno al reanudar Android.
  App.addListener("appUrlOpen", ({ url }) => {
    if (url) openLink(url);
  });

  // La notificación diaria lleva la pantalla donde se resuelve lo que anuncia.
  import("@/native/notifications").then((m) => m.onReminderTap(goTo)).catch(() => {});

  // También cubre el caso en que Android inicia la actividad desde un enlace profundo.
  try {
    const launch = await App.getLaunchUrl();
    // Android sigue devolviendo el mismo enlace si la página se recarga (al entrar con Google, por ejemplo): se atiende una vez.
    if (launch?.url && sessionStorage.getItem(LAUNCH_KEY) !== launch.url) {
      sessionStorage.setItem(LAUNCH_KEY, launch.url);
      await openLink(launch.url);
    }
  } catch {
    /* No hay enlace de inicio: se continúa normalmente. */
  }

  // Control del botón atrás de Android.
  App.addListener("backButton", () => {
    const handled = !window.dispatchEvent(
      new CustomEvent("fiao:back", { cancelable: true })
    );

    if (!handled) App.exitApp();
  });
}
