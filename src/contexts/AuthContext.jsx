import { createContext, useState, useRef, useEffect, useContext, useCallback, useMemo } from "react";
import { authClient } from "@/api/authClient";
import { supabase } from "@/api/supabaseClient";
import { IS_NATIVE } from "@/native/useIsNative";
import { readStoredSession } from "@/lib/network";
import { OFFLINE_MESSAGE } from "@/lib/apiError";
import { queryClientInstance } from "@/lib/query-client";
import { wipeOnLogout } from "@/offline";

/** @type {import("react").Context<any>} */
const AuthContext = createContext(null);

// Si comprobar la sesión tarda más que esto, se muestra "Reintentar" en vez de un spinner sin fin.
const SLOW_CHECK_MS = 12000;

const wipePrivateData = (userId) =>
  wipeOnLogout(userId).catch((error) => console.error("Could not clear offline user data:", error));

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  // null | { type: "connection_error", message }: hay sesión, pero ahora no se puede comprobar.
  const [authError, setAuthError] = useState(null);
  const activeUserIdRef = useRef(null);
  const attemptRef = useRef(0); // cada comprobación tiene su número: solo cuenta la última

  // Deja la app sin usuario. Es el ÚNICO sitio donde se olvida a la persona, así no quedan estados a medias.
  const clearUser = useCallback(() => {
    attemptRef.current += 1;
    activeUserIdRef.current = null;
    queryClientInstance.clear();
    setUser(null);
    setAuthError(null);
    setIsLoadingAuth(false);
  }, []);

  const checkUserAuth = useCallback(async (expectedUserId = null) => {
    const attempt = ++attemptRef.current;
    const isLatest = () => attempt === attemptRef.current;
    setIsLoadingAuth(true);
    const slow = setTimeout(() => {
      if (!isLatest()) return;
      setAuthError({ type: "connection_error", message: OFFLINE_MESSAGE });
      setIsLoadingAuth(false); // la comprobación sigue: si termina bien, entra sola
    }, SLOW_CHECK_MS);

    try {
      const currentUser = await authClient.me();
      if (!isLatest()) return;
      if (expectedUserId && currentUser.id !== expectedUserId) return clearUser();
      if (activeUserIdRef.current && activeUserIdRef.current !== currentUser.id) queryClientInstance.clear();
      activeUserIdRef.current = currentUser.id;
      setUser(currentUser);
      setAuthError(null);
      setIsLoadingAuth(false);
    } catch (error) {
      if (!isLatest()) return;
      if (error.type === "connection_error") {
        // La sesión sigue guardada: se ofrece reintentar, no se cierra.
        setAuthError({ type: "connection_error", message: error.message });
        setIsLoadingAuth(false);
        return;
      }
      if (error.status !== 401) console.error("User auth check failed:", error);
      clearUser();
    } finally {
      clearTimeout(slow);
    }
  }, [clearUser]);

  const checkAppState = useCallback(async () => {
    setAuthError(null);
    // La sesión guardada se lee sin red: abrir la app sin conexión no espera a que se intente renovar.
    const storedId = readStoredSession()?.user?.id;
    if (storedId) return checkUserAuth(storedId);
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) return checkUserAuth(data.session.user.id);
    } catch (error) {
      console.error("App state check failed:", error);
    }
    clearUser();
  }, [checkUserAuth, clearUser]);

  useEffect(() => {
    checkAppState();
  }, [checkAppState]);

  // Limpia los datos privados al cerrar sesión o al cambiar de cuenta (también si ocurre en otra pestaña).
  // Las llamadas asíncronas se ejecutan fuera del callback de Supabase Auth: dentro se bloquearía a sí mismo.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      const previousUserId = activeUserIdRef.current;

      if (event === "SIGNED_OUT") {
        clearUser();
        if (IS_NATIVE && previousUserId) setTimeout(() => wipePrivateData(previousUserId), 0);
        return;
      }

      const nextUserId = session?.user?.id;
      if (event !== "SIGNED_IN" || !nextUserId || nextUserId === previousUserId) return;
      if (previousUserId) {
        clearUser();
        if (IS_NATIVE) setTimeout(() => wipePrivateData(previousUserId), 0);
      }
      setIsLoadingAuth(true);
      setTimeout(() => checkUserAuth(nextUserId), 0);
    });

    return () => data?.subscription?.unsubscribe();
  }, [checkUserAuth, clearUser]);

  const logout = useCallback(() => {
    clearUser();
    authClient.logout("/login").catch((error) => console.error("Could not complete sign out:", error));
  }, [clearUser]);

  // Vuelve a leer los datos del usuario sin mostrar la pantalla de carga (se usa al guardar el perfil).
  // saved = lo que se acaba de guardar. Si no se puede releer el perfil, al menos se muestra eso.
  const refreshUser = useCallback(async (/** @type {Record<string, any>} */ saved = {}) => {
    try {
      const refreshedUser = await authClient.me();
      if (activeUserIdRef.current !== refreshedUser.id) return; // cambió la cuenta mientras tanto
      setUser(refreshedUser);
    } catch (error) {
      console.error("Could not refresh user:", error);
      setUser((current) => (current ? { ...current, ...saved } : current));
    }
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: Boolean(user), isLoadingAuth, authError, logout, checkAppState, refreshUser }),
    [user, isLoadingAuth, authError, logout, checkAppState, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
