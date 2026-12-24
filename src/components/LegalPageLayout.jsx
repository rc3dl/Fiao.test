import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";

export default function LegalPageLayout({ title, updated, intro, notice, sections }) {
  const { language } = useLanguage();
  const es = language === "es";

  return (
    <div className="flex min-h-screen flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />
      <main className="flex-1">
        {/* El ancho en ch deja líneas de unos 70 caracteres */}
        <article className="mx-auto box-content max-w-[48ch] px-4 py-8 text-[0.9375rem] sm:px-6 sm:py-12">
          <Link to="/" className="btn btn-text -ml-2 mb-4">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {es ? "Volver al inicio" : "Back to home"}
          </Link>

          <header className="border-b pb-5" style={{ borderColor: "var(--text)" }}>
            <h1 className="font-heading text-[1.75rem] font-bold leading-tight tracking-tight">{title}</h1>
            <p className="mt-2 text-[0.8125rem]" style={muted}>{es ? "Información legal" : "Legal information"} · {updated}</p>
            <p className="mt-4 leading-7">{intro}</p>
          </header>

          <div className="mt-6 rounded-lg px-4 py-3 text-sm leading-relaxed" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>
            <strong className="mb-1 block">{es ? "Nota sobre el estado del proyecto" : "About the project's status"}</strong>
            {notice}
          </div>

          {sections.map((section, index) => (
            <section key={section.heading} className="mt-9">
              <h2 className="font-heading text-lg font-semibold">{index + 1}. {section.heading}</h2>
              {section.paragraphs?.map((paragraph, paragraphIndex) => (
                <p key={paragraphIndex} className="mt-3 leading-7">{paragraph}</p>
              ))}
              {section.bullets?.length > 0 && (
                <ul className="mt-3 list-disc space-y-2 pl-5 leading-7">
                  {section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                </ul>
              )}
              {section.links?.length > 0 && (
                <ul className="mt-2 text-sm">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <a href={link.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold underline" style={{ color: "var(--accent-text)" }}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <p className="mt-10 border-t pt-5 text-sm leading-relaxed" style={{ ...muted, borderColor: "var(--rule)" }}>
            {es ? "Para consultas de soporte, inicia sesión en tu cuenta y utiliza la sección Contacto." : "For support questions, sign in to your account and use the Contact section."}{" "}
            <Link to="/login" className="font-semibold underline underline-offset-4" style={{ color: "var(--accent-text)" }}>
              {es ? "Iniciar sesión." : "Sign in."}
            </Link>
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
