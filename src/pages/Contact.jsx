import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Note from "@/components/shared/Note";
import PageHeading from "@/components/shared/PageHeading";
import { cardStyle, fieldClass, fieldStyle, labelClass, muted, redButton } from "@/components/shared/styles";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { sendContactMessage } from "@/api/contactApi";
import { validateContact, CONTACT_LIMITS } from "@/lib/contact";
import { useLanguage } from "@/contexts/LanguageContext";
import { CONTACT_FAQ_ZH_HANS, CONTACT_FAQ_ZH_HANT_TW } from "@/lib/contactTranslations.zh";

// Respuestas que solo prometen lo que la web realmente hace.
export const FAQS = [
  {
    q: "Does it work without internet?",
    a: "The web version needs an internet connection. The Android app can keep working offline with limits: changes are saved on the phone and sent when the connection returns, and they are only confirmed once they sync.",
  },
  {
    q: "How do I start using the app?",
    a: "Sign up, tell us about your store, add your customers and start registering credits and payments. No training needed — if you know how to use a notebook, you know how to use FIA'O.",
  },
  {
    q: "Do payment reminders arrive automatically?",
    a: "Not automatically. FIA'O prepares a friendly WhatsApp message for each customer with a pending balance. You review it and send it with one tap from the Clients page.",
  },
  {
    q: "Can I export my reports?",
    a: "Yes. From the Reports page you can download an Excel file or a PDF for any period you choose.",
  },
  {
    q: "What if a customer doesn't pay?",
    a: "FIA'O flags overdue accounts on your Dashboard, in the bell and in Reports, and helps you send reminders. With Automatic Blocking on, it also stops new credit for customers who would go over their limit.",
  },
];

export default function Contact() {
  const { t, language } = useLanguage();
  const faqs = language === "zh-Hans" ? CONTACT_FAQ_ZH_HANS : language === "zh-Hant-TW" ? CONTACT_FAQ_ZH_HANT_TW : FAQS;
  const { user } = useAuth();
  // Nombre y correo ya vienen de tu cuenta; solo cambian si la persona los edita.
  const [draft, setDraft] = useState(/** @type {{ name?: string; email?: string }} */ ({}));
  const [message, setMessage] = useState("");
  const [note, setNote] = useState(null);

  const name = draft.name ?? user?.full_name ?? "";
  const email = draft.email ?? user?.email ?? "";

  const send = useMutation({
    mutationFn: sendContactMessage,
    onSuccess: (_, vars) => {
      setMessage("");
      setNote({ type: "ok", text: "Thanks! We got your message and we'll reply to {email}.", vars: { email: vars.email } });
    },
    onError: (e) => setNote({ type: "error", text: e.message }),
  });

  const submit = (e) => {
    e.preventDefault();
    setNote(null);
    const result = validateContact({ name, email, message });
    if (result.error) return setNote({ type: "error", text: result.error });
    send.mutate(result.values);
  };

  const left = CONTACT_LIMITS.messageMax - message.length;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          {/* Header */}
          <PageHeading title={t("Contact")} lead={t("Here are the usual questions. If yours isn't there, write to us and we'll reply by email.")} />

          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
            {/* FAQ */}
            <section data-tour="contact-faq" className="min-w-0 rounded-[28px] px-5 py-3 sm:px-7" style={cardStyle}>
              <h2 className="sr-only">{t("Frequently asked questions")}</h2>
              <div className="fiao-ruled">
                {faqs.map((item) => (
                  <details key={item.q} className="fiao-details">
                    <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-3 py-3 font-semibold" style={{ color: "var(--text)" }}>
                      {t(item.q)}
                      <ChevronDown className="h-5 w-5 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
                    </summary>
                    <p className="pb-4 text-sm leading-relaxed" style={muted}>{t(item.a)}</p>
                  </details>
                ))}
              </div>
            </section>

            {/* Contact form */}
            <div data-tour="contact-form" className="min-w-0 rounded-[28px] p-5 sm:p-7" style={cardStyle}>
              <h2 className="font-bold text-xl mb-5" style={{ color: "var(--text)" }}>{t("Send us a message")}</h2>
              <form onSubmit={submit} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="contact-name" className={labelClass} style={muted}>{t("Name")}</label>
                  <input
                    id="contact-name"
                    value={name}
                    onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setNote(null); }}
                    placeholder={t("Your name")}
                    maxLength={CONTACT_LIMITS.name}
                    className={fieldClass}
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className={labelClass} style={muted}>{t("Email (where we'll reply)")}</label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => { setDraft({ ...draft, email: e.target.value }); setNote(null); }}
                    placeholder={t("you@example.com")}
                    maxLength={CONTACT_LIMITS.email}
                    className={fieldClass}
                    style={fieldStyle}
                  />
                </div>
                <div>
                  <label htmlFor="contact-message" className={labelClass} style={muted}>{t("Message")}</label>
                  <textarea
                    id="contact-message"
                    value={message}
                    onChange={(e) => { setMessage(e.target.value); setNote(null); }}
                    placeholder={t("Tell us how we can help you")}
                    rows={5}
                    maxLength={CONTACT_LIMITS.messageMax}
                    className={`${fieldClass} resize-none`}
                    style={fieldStyle}
                  />
                  <p className="text-xs mt-1 text-right" style={{ color: left < 100 ? "var(--bad-text)" : "var(--text-muted)" }}>
                    {left} {t("characters left")}
                  </p>
                </div>

                <Note note={note} className="" />

                <button
                  type="submit"
                  disabled={send.isPending}
                  className="w-full min-h-12 rounded-full font-bold text-sm disabled:opacity-60"
                  style={redButton}
                >
                  {send.isPending ? t("Sending...") : t("Send message")}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
