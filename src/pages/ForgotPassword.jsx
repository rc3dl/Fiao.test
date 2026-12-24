import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Mail } from "lucide-react";
import { authClient } from "@/api/authClient";
import AuthLayout from "@/components/AuthLayout";
import { EmailField } from "@/components/auth/AuthField";
import AuthMessage from "@/components/auth/AuthMessage";
import SubmitButton from "@/components/auth/SubmitButton";
import { useLanguage } from "@/contexts/LanguageContext";

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setFailed(false);
    try {
      await authClient.resetPasswordRequest(email);
      setSent(true); // mensaje genérico: no revela si la cuenta existe
    } catch {
      // Fallo técnico (red, límite de envíos, configuración): aviso neutro que no dice nada sobre la cuenta y permite reintentar
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      icon={Mail}
      title={t("Reset password")}
      subtitle={t("We'll send you a link to reset it")}
      footer={
        <Link to="/login" className="text-primary font-medium hover:underline">
          <ArrowLeft className="w-3 h-3 inline mr-1" aria-hidden="true" />{t("Back to log in")}
        </Link>
      }
    >
      {sent ? (
        <AuthMessage tone="ok">If an account exists with that email, you&apos;ll receive a password reset link shortly.</AuthMessage>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {failed && <AuthMessage>We could not complete the request right now. Please try again in a moment.</AuthMessage>}
          <EmailField label="Email address" value={email} onChange={setEmail} />
          <SubmitButton busy={loading} label="Send reset link" busyLabel="Sending..." />
        </form>
      )}
    </AuthLayout>
  );
}
