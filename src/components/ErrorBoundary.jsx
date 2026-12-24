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

function Fallback() {
  const { t } = useLanguage();
  const button = "min-h-11 inline-flex items-center px-6 py-2.5 rounded-full text-sm font-bold";
  return (
    <main className="min-h-screen flex items-center justify-center p-6" style={{ backgroundColor: "var(--page-bg)" }}>
      <div role="alert" className="w-full max-w-md rounded-3xl p-8 text-center" style={{ backgroundColor: "var(--white)" }}>
        <h1 className="font-bold text-xl mb-2" style={{ color: "var(--text)" }}>{t("Something went wrong on this screen")}</h1>
        <p className="text-sm mb-6" style={{ color: "var(--text-muted)" }}>
          {t("Your data is safe. Reload the page, or go back to the start.")}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => window.location.reload()} className={button} style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}>
            {t("Reload")}
          </button>
          <a href={withBase("/")} className={`${button} border`} style={{ color: "var(--text)", borderColor: "var(--border-cream)" }}>
            {t("Go Home")}
          </a>
        </div>
      </div>
    </main>
  );
}

export default function ErrorBoundary({ children }) {
  const { pathname } = useLocation();
  return (
    <Boundary resetKey={pathname} fallback={<Fallback />}>
      {children}
    </Boundary>
  );
}
