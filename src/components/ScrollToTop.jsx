import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

const getHashId = (hash) => {
  const rawId = hash.slice(1);

  try {
    return decodeURIComponent(rawId);
  } catch {
    return rawId;
  }
};

export default function ScrollToTop() {
  const { pathname, hash, key } = useLocation();
  const navigationType = useNavigationType();
  const firstKey = useRef(key); // la dirección con la que se abrió la web

  useEffect(() => {
    // Atrás y adelante conservan su posición. Abrir la web en "/#preguntas" también es "POP", pero sí debe bajar.
    if (navigationType === "POP" && !(hash && key === firstKey.current)) return;

    if (hash) {
      const id = getHashId(hash);
      let tries = 0;
      // La página se descarga aparte: se espera a que la sección exista (como mucho, 5 segundos).
      const timer = window.setInterval(() => {
        const section = document.getElementById(id);
        section?.scrollIntoView({ behavior: "smooth" });
        tries += 1;
        if (section || tries >= 100) window.clearInterval(timer);
      }, 50);
      return () => window.clearInterval(timer);
    }

    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, key, navigationType]);

  return null;
}
