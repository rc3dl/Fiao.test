import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import Note from "@/components/shared/Note";
import PageHeader from "@/components/shared/PageHeader";
import { muted } from "@/components/shared/styles";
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
    <li>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="row-link -mx-2 flex min-h-14 w-[calc(100%+1rem)] items-center justify-between gap-3 rounded-lg px-2 py-3 text-left">
        <span className="min-w-0 text-[0.9375rem] font-semibold">{t(item.q)}</span>
        <Plus className={`h-4 w-4 flex-shrink-0 transition-transform ${open ? "rotate-45" : ""}`} style={{ color: "var(--accent-text)" }} aria-hidden="true" />
      </button>
      {open && <p className="pb-4 pr-7 text-sm leading-relaxed" style={muted}>{t(item.a)}</p>}
    </li>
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
    <>
      <PageHeader title={t("Have questions? We are here to help")}>
        {t("Check out the FAQs below or send us a message and we'll get back to you by email.")}
      </PageHeader>

      <div className="grid items-start gap-x-12 gap-y-10 lg:grid-cols-2">
        <section data-tour="contact-faq" className="min-w-0">
          <h2 className="border-b pb-2 font-heading text-lg font-semibold" style={{ borderColor: "var(--text)" }}>{t("Frequently asked questions")}</h2>
          <ul className="ruled">
            {FAQS.map((f) => (
              <FaqItem key={f.q} item={f} />
            ))}
          </ul>
        </section>

        <div data-tour="contact-form" className="sheet min-w-0 p-5 sm:p-6">
          <h2 className="mb-4 font-heading text-lg font-semibold">{t("Send us a message")}</h2>
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div>
              <label htmlFor="contact-name" className="field-label">{t("Name")}</label>
              <input
                id="contact-name"
                value={name}
                onChange={(e) => { setDraft({ ...draft, name: e.target.value }); setNote(null); }}
                placeholder={t("Your name")}
                maxLength={CONTACT_LIMITS.name}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="field-label">{t("Email (where we'll reply)")}</label>
              <input
                id="contact-email"
                type="email"
                value={email}
                onChange={(e) => { setDraft({ ...draft, email: e.target.value }); setNote(null); }}
                placeholder="you@example.com"
                maxLength={CONTACT_LIMITS.email}
                className="field"
              />
            </div>
            <div>
              <label htmlFor="contact-message" className="field-label">{t("Message")}</label>
              <textarea
                id="contact-message"
                value={message}
                onChange={(e) => { setMessage(e.target.value); setNote(null); }}
                placeholder={t("Tell us how we can help you")}
                rows={5}
                maxLength={CONTACT_LIMITS.messageMax}
                className="field resize-none"
              />
              <p className="field-hint text-right" style={left < 100 ? { color: "var(--bad-text)" } : undefined}>
                {left} {t("characters left")}
              </p>
            </div>

            <Note note={note} />

            <button type="submit" disabled={send.isPending} className="btn btn-primary w-full">
              {send.isPending ? t("Sending...") : t("Send message")}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
