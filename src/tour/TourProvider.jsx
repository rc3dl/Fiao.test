import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { authClient } from "@/api/authClient";
import { useLanguage } from "@/contexts/LanguageContext";
import { isProfileComplete } from "@/lib/settings";
import { TOUR_STEPS } from "@/tour/tourSteps";
import { buildTour, enableTips, hasSeenTour, markTourSeen, pagesWithTour, isMobileWidth } from "@/tour/tour";
import Practice from "@/tour/Practice";
import TourOverlay from "@/tour/TourOverlay";

const TourContext = createContext(null);
const PAGES_WITH_TOUR = pagesWithTour(TOUR_STEPS);
// Recuerda que el tutorial ya se mostró: en este dispositivo y en la cuenta (así no sale en otro teléfono ni tras reinstalar)
function rememberSeen(userId) {
  markTourSeen(userId);
  authClient.markTourSeen().catch(() => {});
}

const AUTO_START_DELAY = 1200; // da tiempo a que cargue el Dashboard antes de abrir la bienvenida

// La práctica se dibuja fuera del ErrorBoundary de la app: si falla, se cierra y la app sigue.
class CloseOnError extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

// Lo que usan los demás componentes: el botón "?" y la fila de Profile.
export function useTour() {
  return useContext(TourContext) ?? { active: false, canStart: false, pageTourAvailable: false, start() {}, stop() {} };
}

// El "director" del tutorial: sabe en qué paso va, cambia de página cuando hace falta
// y abre solo la primera vez que alguien entra a la app.
export default function TourProvider({ children }) {
  const { user, isAuthenticated, isLoadingAuth } = useAuth();
  const { language } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const [session, setSession] = useState(null); // recorrido: { steps, index, direction } · práctica: { practice: true, path, first }
  const settled = useRef(new Set()); // páginas que ya terminaron de cargar durante este tutorial
  const autoTriedUsers = useRef(new Set());
  const autoTimer = useRef(null);

  const userId = user?.id;
  const canTour = Boolean(isAuthenticated && isProfileComplete(user));

  const start = useCallback(
    (scope = "all") => {
      if (!canTour) return;
      const steps = scope === "page" ? buildTour(TOUR_STEPS, { pathname: location.pathname, mobile: isMobileWidth(window.innerWidth) }) : [];
      settled.current = new Set();
      setSession(steps.length > 0 ? { steps, index: 0, direction: 1 } : { practice: true, path: location.pathname, first: scope === "first" });
    },
    [canTour, location.pathname]
  );

  // Cerrar (o terminar): se recuerda que esta persona ya lo vio para no volver a abrirlo sola
  const stop = useCallback(() => {
    setSession(null);
    if (userId) rememberSeen(userId);
  }, [userId]);

  const next = useCallback(() => {
    if (!session) return;
    if (session.index >= session.steps.length - 1) return stop();
    setSession({ ...session, index: session.index + 1, direction: 1 });
  }, [session, stop]);

  const back = useCallback(() => {
    if (!session || session.index === 0) return;
    setSession({ ...session, index: session.index - 1, direction: -1 });
  }, [session]);

  // Un paso cuyo elemento no existe se salta, en la dirección en que iba la persona
  const skip = useCallback(() => {
    if (!session) return;
    const target = session.index + session.direction;
    if (target >= session.steps.length) return stop();
    if (target < 0) return setSession({ ...session, index: 0, direction: 1 });
    setSession({ ...session, index: target });
  }, [session, stop]);

  // Cambiar de página cuando el paso lo pide
  useEffect(() => {
    if (!session) return;
    // La práctica no cambia de página: si la app navega por debajo (el widget, un aviso), se cierra
    if (session.practice) {
      if (session.path !== location.pathname) setSession(null);
      return;
    }
    const step = session.steps[session.index];
    if (step.path !== location.pathname) navigate(step.path, { replace: true });
  }, [session, location.pathname, navigate]);

  // Si se cierra la sesión mientras el tutorial está abierto, se cierra también
  useEffect(() => {
    if (session && !canTour) setSession(null);
  }, [session, canTour]);

  // Primera vez: se abre solo en el Dashboard
  useEffect(() => {
    if (isLoadingAuth || !canTour || !userId) return undefined;
    if (location.pathname !== "/dashboard") return undefined;
    if (autoTriedUsers.current.has(userId)) return undefined;

    // Ya lo vio en este dispositivo o en cualquier otro (queda guardado en la cuenta)
    if (user?.tour_seen || hasSeenTour(userId)) {
      autoTriedUsers.current.add(userId);
      if (!user?.tour_seen || !hasSeenTour(userId)) rememberSeen(userId); // sincroniza dispositivo y cuenta
      return undefined;
    }

    autoTimer.current = setTimeout(() => {
      if (document.querySelector("[role=alertdialog]")) return; // primero la actualización; saldrá la próxima vez
      autoTriedUsers.current.add(userId);
      rememberSeen(userId); // se recuerda al abrirse (no al terminar): así no vuelve a salir solo aunque se cierre la app
      enableTips(userId);
      start("first");
    }, AUTO_START_DELAY);
    return () => clearTimeout(autoTimer.current);
  }, [isLoadingAuth, canTour, userId, user?.tour_seen, location.pathname, start]);
  useEffect(() => () => clearTimeout(autoTimer.current), []);

  const value = useMemo(
    () => ({
      active: Boolean(session),
      canStart: canTour,
      pageTourAvailable: canTour && PAGES_WITH_TOUR.has(location.pathname),
      start,
      stop,
    }),
    [session, canTour, location.pathname, start, stop]
  );

  return (
    <TourContext.Provider value={value}>
      {children}
      {session?.practice && (
        <CloseOnError onError={stop}>
          <Practice onClose={stop} onClients={session.first ? () => { stop(); navigate("/clients"); } : undefined} />
        </CloseOnError>
      )}
      {session?.steps && (
        <TourOverlay
          step={session.steps[session.index]}
          index={session.index}
          total={session.steps.length}
          pathname={location.pathname}
          language={language}
          settled={settled.current}
          onNext={next}
          onBack={back}
          onClose={stop}
          onSkip={skip}
        />
      )}
    </TourContext.Provider>
  );
}
