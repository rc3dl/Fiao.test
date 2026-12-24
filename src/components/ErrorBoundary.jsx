import React from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "@/contexts/LanguageContext";
import { withBase } from "@/lib/withBase";

// Última red de seguridad: si una pantalla falla al dibujarse, se avisa en vez de dejar la página en blanco.
class Boundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("A screen failed:", error, info?.componentStack);
  }

  // Al ir a otra página se vuelve a intentar.
  componentDidUpdate(previous) {
    if (previous.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    return this.state.error ? this.props.fallback : this.props.children;
  }
}

// inside: el fallo es de una página dentro del armazón; el menú sigue a la vista y ya hay un <main>.
function Fallback({ inside }) {
  const { t } = useLanguage();
  const Box = inside ? "div" : "main";
  return (
    <Box className={inside ? "py-8" : "min-h-screen flex items-center justify-center p-6"}>
      <div role="alert" className="sheet w-full max-w-lg p-7 sm:p-8">
        <h1 className="font-heading font-bold text-xl mb-2" style={{ color: "var(--text)" }}>{t("Something went wrong on this screen")}</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          {t("Your data is safe. Reload the page, or go back to the start.")}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => window.location.reload()} className="btn btn-primary">
            {t("Reload")}
          </button>
          <a href={withBase("/")} className="btn btn-plain">
            {t("Go Home")}
          </a>
        </div>
      </div>
    </Box>
  );
}

/** @param {{ children: React.ReactNode, inside?: boolean }} props */
export default function ErrorBoundary({ children, inside = false }) {
  const { pathname } = useLocation();
  return (
    <Boundary resetKey={pathname} fallback={<Fallback inside={inside} />}>
      {children}
    </Boundary>
  );
}
