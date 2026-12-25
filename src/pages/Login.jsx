import React, { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { authClient } from "@/api/authClient";
import AuthLayout from "@/components/AuthLayout";
import { EmailField, PasswordField } from "@/components/auth/AuthField";
import AuthMessage from "@/components/auth/AuthMessage";
import ProviderLogin from "@/components/auth/ProviderLogin";
import SubmitButton from "@/components/auth/SubmitButton";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { AUTH_LINK } from "@/lib/authLink";
import { registerLink, safeReturnTo } from "@/lib/authReturnTo";

export default function Login() {
  const { t } = useLanguage();
  const { isAuthenticated, authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(AUTH_LINK.error || "");
  const [loading, setLoading] = useState(false);
  const returnTo = safeReturnTo(); // página a la que se quería ir antes de pedir el acceso

  // Al entrar, AuthContext carga el perfil y se pasa a la página pedida sin recargar la web.
  // Si hay sesión pero no se puede comprobar (authError), la página privada ofrece reintentar.
  if (isAuthenticated || authError) return <Navigate to={returnTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authClient.loginViaEmailPassword(email, password);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={t("Welcome back")}
      subtitle={t("Log in to your account")}
      footer={
        <>
          {t("Don't have an account?")}{" "}
          <Link to={registerLink(returnTo)} className="text-primary font-medium hover:underline">
            {t("Create one")}
          </Link>
        </>
      }
    >
      <ProviderLogin returnTo={returnTo} disabled={loading} onError={setError} />
      <AuthMessage>{error}</AuthMessage>

      <form onSubmit={handleSubmit} className="space-y-4">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField
          id="password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          action={
            <Link to="/forgot-password" className="relative text-xs text-primary hover:underline after:absolute after:-inset-x-1 after:-top-4 after:-bottom-2">
              {t("Forgot password?")}
            </Link>
          }
        />
        <SubmitButton busy={loading} label="Log in" busyLabel="Logging in..." />
      </form>
    </AuthLayout>
  );
}
