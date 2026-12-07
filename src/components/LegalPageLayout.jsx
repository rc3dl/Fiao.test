import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";

export default function LegalPageLayout({ title, updated, intro, notice, sections }) {
  const { language } = useLanguage();
  const es = language === "es";

  return (
    <div className="fx-site">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
          <Link to="/" className="fx-link inline-flex items-center gap-2 text-sm">
            <ArrowLeft className="h-4 w-4" />
            {es ? "Volver al inicio" : "Back to home"}
          </Link>

          <article className="mt-7 overflow-hidden rounded-2xl" style={{ backgroundColor: "var(--surface)", border: "1px solid var(--fiao-border-panel)" }}>
            <header className="px-6 py-8 sm:px-10 sm:py-10" style={{ backgroundColor: "var(--surface-alt)", borderBottom: "1px solid var(--fiao-border-panel)" }}>
              <span className="fx-label fx-text-brand">
                {es ? "Información legal" : "Legal information"}
              </span>
              <h1 className="fx-h1 mt-2" style={{ color: "var(--text)" }}>{title}</h1>
              <p className="fx-small mt-3 fx-text-faint">{updated}</p>
              <p className="fx-body mt-5 max-w-3xl fx-text-secondary">{intro}</p>
            </header>

            <div className="space-y-7 px-6 py-8 sm:px-10 sm:py-10">
              <div className="rounded-2xl border px-5 py-4 text-sm leading-relaxed" style={{ backgroundColor: "var(--warn-bg)", borderColor: "var(--warn-text)", color: "var(--warn-text)" }}>
                <strong className="block mb-1">{es ? "Nota sobre el estado del proyecto" : "About the project's status"}</strong>
                {notice}
              </div>

              {sections.map((section, index) => (
                <section key={section.heading}>
                  <h2 className="text-lg font-bold sm:text-xl" style={{ color: "var(--text)" }}>{index + 1}. {section.heading}</h2>
                  {section.paragraphs?.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex} className="mt-3 text-sm leading-7" style={{ color: "var(--text-muted)" }}>{paragraph}</p>
                  ))}
                  {section.bullets?.length > 0 && (
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7" style={{ color: "var(--text-muted)" }}>
                      {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                    </ul>
                  )}
                  {section.links?.length > 0 && (
                    <ul className="mt-3 space-y-2 text-sm">
                      {section.links.map((link) => (
                        <li key={link.label}>
                          <a href={link.href} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4" style={{ color: "var(--accent-text)" }}>{link.label}</a>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              ))}

              <div className="border-t pt-6" style={{ borderColor: "var(--border-cream)" }}>
                <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>
                  {es ? "Para consultas de soporte, inicia sesión en tu cuenta y utiliza la sección Contacto." : "For support questions, sign in to your account and use the Contact section."}{" "}
                  <Link to="/login" className="font-semibold underline underline-offset-4" style={{ color: "var(--accent-text)" }}>
                    {es ? "Iniciar sesión." : "Sign in."}
                  </Link>
                </p>
              </div>
            </div>
          </article>
        </div>
      </main>
      <Footer />
    </div>
  );
}
