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
    <div className="flex min-h-screen flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-3xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <Link to="/" className="inline-flex items-center gap-2 min-h-11 text-sm font-semibold text-white hover:underline">
            <ArrowLeft className="h-4 w-4" />
            {es ? "Volver al inicio" : "Back to home"}
          </Link>

          <h1 className="mt-6 text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="mt-2 text-sm text-white">{updated}</p>
          <p className="mt-5 max-w-[68ch] text-pretty leading-relaxed text-white">{intro}</p>

          <article className="mt-8 rounded-[28px]" style={{ backgroundColor: "var(--surface)", boxShadow: "var(--shadow-card)" }}>
            <div className="space-y-7 px-6 py-8 sm:px-10 sm:py-10">
              <div className="rounded-2xl px-5 py-4 text-sm leading-relaxed" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
                <strong className="block mb-1">{es ? "Nota sobre el estado del proyecto" : "About the project's status"}</strong>
                {notice}
              </div>

              {sections.map((section, index) => (
                <section key={section.heading}>
                  <h2 className="text-lg font-bold sm:text-xl" style={{ color: "var(--text)" }}>{index + 1}. {section.heading}</h2>
                  {section.paragraphs?.map((paragraph, paragraphIndex) => (
                    <p key={paragraphIndex} className="mt-3 text-[0.9375rem] leading-7" style={{ color: "var(--text-muted)" }}>{paragraph}</p>
                  ))}
                  {section.bullets?.length > 0 && (
                    <ul className="mt-3 list-disc space-y-2 pl-5 text-[0.9375rem] leading-7" style={{ color: "var(--text-muted)" }}>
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
