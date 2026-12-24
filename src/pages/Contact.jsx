import React, { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Note from "@/components/shared/Note";
import PageHeading from "@/components/shared/PageHeading";
import { cardStyle, fieldClass, fieldStyle, labelClass, muted, redButton } from "@/components/shared/styles";
import { Plus } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { sendContactMessage } from "@/api/contactApi";
import { validateContact, CONTACT_LIMITS } from "@/lib/contact";
import { useLanguage } from "@/contexts/LanguageContext";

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

function FaqItem({ item }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl overflow-hidden" style={cardStyle}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full flex items-center justify-between px-5 py-4 text-left"
      >
        <span className="font-semibold text-sm sm:text-base" style={{ color: "var(--text)" }}>{t(item.q)}</span>
        <span className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ml-3" style={{ backgroundColor: "var(--warn-bg)" }}>
          <Plus className={`w-4 h-4 transition-transform ${open ? "rotate-45" : ""}`} style={{ color: "var(--accent-text)" }} />
        </span>
      </button>
      {open && (
        <div className="px-5 pb-4">
          <p className="text-sm leading-relaxed" style={{ color: "var(--text-muted)" }}>{t(item.a)}</p>
        </div>
      )}
    </div>
  );
}

export default function Contact() {
  const { t } = useLanguage();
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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8">
          {/* Header */}
          <PageHeading title={t("Have questions? We are here to help")} lead={t("Check out the FAQs below or send us a message and we'll get back to you by email.")} />

          <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-5">
            {/* FAQ */}
            <div data-tour="contact-faq" className="space-y-3">
              {FAQS.map((f) => (
                <FaqItem key={f.q} item={f} />
              ))}
            </div>

            {/* Contact form */}
            <div data-tour="contact-form" className="rounded-2xl p-5 sm:p-7" style={cardStyle}>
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
                    placeholder="you@example.com"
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