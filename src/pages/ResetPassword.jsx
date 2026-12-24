import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Lock } from "lucide-react";
import { authClient } from "@/api/authClient";
import AuthLayout from "@/components/AuthLayout";
import { PasswordField } from "@/components/auth/AuthField";
import AuthMessage from "@/components/auth/AuthMessage";
import SubmitButton from "@/components/auth/SubmitButton";
import LoadingScreen from "@/components/LoadingScreen";
import { useLanguage } from "@/contexts/LanguageContext";
import { AUTH_LINK, recovery } from "@/lib/authLink";
import { PASSWORD_HINT, checkNewPassword } from "@/lib/password";
import { withBase } from "@/lib/withBase";

export default function ResetPassword() {
  const { t } = useLanguage();
  const [ready, setReady] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Hace falta haber llegado por el enlace del correo. Tener otra sesión abierta no basta:
  // con un enlace caducado se cambiaría la contraseña de esa otra cuenta.
  useEffect(() => {
    if (!recovery.active()) return setReady(false);
    authClient.hasSession().then(setReady).catch(() => setReady(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = checkNewPassword(newPassword, confirmPassword);
    setError(problem);
    if (problem) return;
    setLoading(true);
    try {
      await authClient.resetPassword({ newPassword });
      recovery.finish();
      window.location.href = withBase("/login");
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (ready === null) return <LoadingScreen />;

  if (!ready) {
    return (
      <AuthLayout
        icon={AlertTriangle}
        title={t("Invalid reset link")}
        subtitle={t("This password reset link is missing or invalid")}
        footer={
          <Link to="/forgot-password" className="text-primary font-medium hover:underline">
            {t("Request a new link")}
          </Link>
        }
      >
        <p className="text-sm text-foreground text-center">
          {t(AUTH_LINK.error || "The link you used appears to be incomplete. Please request a new password reset email.")}
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={Lock} title={t("New password")} subtitle={t("Enter your new password below")}>
      <AuthMessage>{error}</AuthMessage>
      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordField id="password" label="New Password" autoComplete="new-password" autoFocus value={newPassword} onChange={setNewPassword} hint={PASSWORD_HINT} />
        <PasswordField id="confirm" label="Confirm Password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} />
        <SubmitButton busy={loading} label="Reset password" busyLabel="Resetting..." />
      </form>
    </AuthLayout>
  );
}
