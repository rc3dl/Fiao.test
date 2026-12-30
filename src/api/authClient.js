
import { supabase } from "@/api/supabaseClient";
import { SUPABASE_CONFIGURED, APP_URL } from "@/lib/env";
import { OAUTH_STARTED_KEY } from "@/lib/oauthReturn";
import { clearStoredSession, isNetworkError, isTransientError, readStoredSession } from "@/lib/network";
import { ApiError, OFFLINE_MESSAGE, SERVER_MESSAGE, SESSION_MESSAGE, toApiError, unwrap } from "@/lib/apiError";
import { currentUser } from "@/api/session";
import { withBase } from "@/lib/withBase";
import { IS_NATIVE } from "@/native/useIsNative";
import { mutate, wipeOnLogout } from "@/offline";
import { mergeProfileCache } from "@/lib/profileCache";

// Los textos van en inglés porque son claves de traducción: la pantalla los muestra con t().
const NO_CONFIG = "This version of the app was built without its settings. Contact support.";
const assertReady = () => {
  if (!SUPABASE_CONFIGURED) throw new ApiError(NO_CONFIG);
};

// Mensajes de Supabase Auth que la persona puede corregir por sí misma.
/** @type {[RegExp, string][]} */
const AUTH_MESSAGES = [
  [/unsupported provider|provider.*(not enabled|disabled)/i, "This sign-in method is not available."],
  [/Google did not return an ID token/i, "Google did not return an ID token. Please try again."],
  [/email not confirmed/i, "Your email is not verified yet. Sign up again to receive another code."],
  [/invalid login credentials/i, "Wrong email or password."],
  [/already registered|already exists/i, "This email is already registered. Sign in."],
  [/expired|otp|token/i, "The code is not valid or has expired. Ask for another one."],
  [/password/i, "Choose a different password with at least 8 characters."],
  [/rate limit|too many|security purposes/i, "Too many attempts. Wait a minute and try again."],
];

const fail = (error) => {
  if (!error) return;
  if (isNetworkError(error) || error.status === 0) throw new ApiError(OFFLINE_MESSAGE, { network: true, detail: error.message });
  if (Number(error.status) >= 500) throw new ApiError(SERVER_MESSAGE, { status: error.status, detail: error.message });
  const known = AUTH_MESSAGES.find(([pattern]) => pattern.test(error.message));
  if (!known) console.error("Supabase Auth:", error.code || error.status || "", error.message);
  throw new ApiError(known ? known[1] : "We could not complete that. Try again in a moment.", { status: error.status, detail: error.message });
};

// Perfil guardado en el teléfono: permite entrar sin conexión. Solo existe en Android.
const profileCacheKey = (userId) => `fiao:me:${userId}`;
function cachedProfile(userId) {
  if (!IS_NATIVE || !userId) return null;
  try {
    return JSON.parse(localStorage.getItem(profileCacheKey(userId)));
  } catch {
    return null;
  }
}

const NATIVE_CHECK_MS = 4000; // con perfil guardado, no se espera más que esto a que responda el servidor
const giveUpAfter = (ms) =>
  new Promise((resolve) => setTimeout(() => resolve({ data: null, error: new Error("Network request timed out") }), ms));

// Cierra la sesión solo en este dispositivo. Si no hay red, la borra igualmente.
async function forgetSession() {
  const { error } = await supabase.auth.signOut({ scope: "local" }).catch((e) => ({ error: e }));
  if (error) clearStoredSession();
}

const PROFILE_FIELDS = ["full_name", "store_name", "phone", "address", "ruc"];
const OAUTH_PROVIDERS = new Set(["google", "apple", "facebook", "azure"]);

export const authClient = {
  // Quién ha iniciado sesión y su perfil.
  // Solo se cierra la sesión cuando el servidor dice que ya no vale. Un corte de red o un fallo pasajero
  // lanza un error recuperable ("connection_error") y la sesión se conserva.
  async me() {
    const cached = cachedProfile(readStoredSession()?.user?.id);
    if (cached && navigator.onLine === false) return cached;

    const check = supabase.auth.getUser().catch((error) => ({ data: null, error }));
    const { data, error } = await (cached ? Promise.race([check, giveUpAfter(NATIVE_CHECK_MS)]) : check);

    if (error && isTransientError(error)) {
      if (cached) return cached;
      throw Object.assign(toApiError(error), { type: "connection_error" });
    }
    if (error || !data?.user) {
      await forgetSession();
      throw new ApiError(SESSION_MESSAGE, { status: 401 });
    }

    const u = data.user;
    const profile = await supabase.from("profiles").select("*").eq("id", u.id).maybeSingle();
    if (profile.error) {
      // Un fallo al leer el perfil NO se convierte en un perfil vacío (mandaría a repetir la configuración).
      if (cached && isTransientError(profile.error, profile.status)) return cached;
      throw Object.assign(toApiError(profile.error, profile.status), { type: "connection_error" });
    }
    const p = profile.data;

    const me = {
      id: u.id,
      email: u.email,
      full_name: p?.full_name || u.user_metadata?.full_name || "",
      store_name: p?.store_name || "",
      phone: p?.phone || "",
      address: p?.address || "",
      ruc: p?.ruc || "",
      tour_seen: Boolean(u.user_metadata?.fiao_tour_v1), // el tutorial ya se mostró a esta cuenta (en cualquier dispositivo)
    };
    if (IS_NATIVE) localStorage.setItem(profileCacheKey(u.id), JSON.stringify(me)); // para poder entrar sin conexión
    return me;
  },

  // Guarda en la cuenta (metadatos de Supabase Auth, sin tocar tablas) que el tutorial ya se mostró.
  async markTourSeen() {
    const { error } = await supabase.auth.updateUser({ data: { fiao_tour_v1: true } });
    fail(error);
  },

  async updateMe(fields) {
    const user = await currentUser();
    const values = {};
    PROFILE_FIELDS.forEach((k) => {
      if (k in fields) values[k] = fields[k];
    });
    const row = {
      id: user.id,
      ...values,
      updated_at: new Date().toISOString(),
    };

    const result = await mutate(
      {
        type: "profile.update",
        table: "profiles",
        record_id: user.id,
        group: `profiles:${user.id}`,
        payload: values,
      },
      async () => {
        unwrap(await supabase.from("profiles").upsert(row));
      }
    );
    if (IS_NATIVE) mergeProfileCache(localStorage, user.id, values);
    return result;
  },

  async loginViaEmailPassword(email, password) {
    assertReady();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    fail(error);
  },

  async register({ email, password }) {
    assertReady();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    fail(error);

    if (
      data?.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      throw new ApiError("This email is already registered. Sign in.");
    }

    return { needsVerification: !data?.session };
  },

  async verifyOtp({ email, otpCode }) {
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token: otpCode,
      type: "signup",
    });

    fail(error);

    return { access_token: data?.session?.access_token };
  },

  async resendOtp(email) {
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
    });

    fail(error);
  },

  async resetPasswordRequest(email) {
    assertReady();
    // En Android el enlace del correo debe abrir la versión web (https://localhost no existe fuera de la app).
    const webReset = IS_NATIVE && APP_URL ? `${APP_URL}/reset-password` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: webReset || `${window.location.origin}${withBase("/reset-password")}`,
    });
    fail(error);
  },

  // La sesión que abrió el enlace del correo. Si el enlace falla, supabase-js conserva la que hubiera antes,
  // y se cambiaría la contraseña de esa otra cuenta.
  async hasRecoverySession() {
    const { error } = await supabase.auth.initialize();
    return !error && this.hasSession();
  },

  async hasSession() {
    const { data } = await supabase.auth.getSession();
    return !!data?.session;
  },

  async resetPassword({ newPassword }) {
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    fail(error);
    // Contraseña nueva: se cierran también las sesiones de los demás dispositivos.
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) clearStoredSession();
  },

  async loginWithProvider(provider, returnTo = "/dashboard") {
    assertReady();
    if (!OAUTH_PROVIDERS.has(provider)) throw new ApiError("This sign-in method is not available.");

    // Android: Google usa Credential Manager y entrega el ID token directamente a Supabase.
    // Los demás proveedores pasan por el navegador del teléfono, con PKCE.
    if (IS_NATIVE && provider === "google") {
      const { loginWithGoogleNative } = await import("@/native/googleAuth");
      try {
        await loginWithGoogleNative(returnTo);
      } catch (error) {
        fail(error);
      }
      return;
    }

    if (IS_NATIVE) {
      // Android: los demás proveedores OAuth se abren en el navegador del sistema.
      // Supabase devuelve a la app por NATIVE_REDIRECT (lo recibe src/native/native.js).
      const { startOAuth } = await import("@/native/oauthPkce");
      const { url, error: oauthError } = await startOAuth(provider);
      fail(oauthError);
      try {
        const { Browser } = await import("@capacitor/browser");
        localStorage.setItem(OAUTH_STARTED_KEY, String(Date.now())); // native.js solo acepta un retorno que se pidió aquí
        await Browser.open({ url });
      } catch (error) {
        fail(error);
      }
      return;
    }

    // En web se conserva exactamente el inicio de sesión OAuth que ya existía.
    const webOptions = { redirectTo: window.location.origin + withBase(returnTo) };
    if (provider === "azure") webOptions.scopes = "email";
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: webOptions,
    });
    fail(error);
  },

  // Cerrar sesión siempre cierra: sin red, signOut() devuelve un error y no borra nada, así que se borra aquí.
  async logout(redirectUrl) {
    const userId = readStoredSession()?.user?.id;
    if (IS_NATIVE && userId) await wipeOnLogout(userId).catch(() => {});
    if (IS_NATIVE) await import("@/native/oauthPkce").then((m) => m.forgetOAuth()).catch(() => {});
    const { error } = await supabase.auth.signOut().catch((e) => ({ error: e }));
    if (error) clearStoredSession();

    if (redirectUrl) {
      window.location.href = withBase(redirectUrl);
    }
  },
};
