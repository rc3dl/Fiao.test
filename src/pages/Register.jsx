import React, { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Mail, UserPlus } from "lucide-react";
import { authClient } from "@/api/authClient";
import AuthLayout from "@/components/AuthLayout";
import { EmailField, PasswordField } from "@/components/auth/AuthField";
import AuthMessage from "@/components/auth/AuthMessage";
import ProviderLogin from "@/components/auth/ProviderLogin";
import SubmitButton from "@/components/auth/SubmitButton";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { loginLink, safeReturnTo } from "@/lib/authReturnTo";
import { PASSWORD_HINT, checkNewPassword } from "@/lib/password";

const RESEND_WAIT_S = 60; // Supabase no acepta otro envío antes de un minuto

export default function Register() {
  const { t } = useLanguage();
  const { isAuthenticated, authError } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false); // false = formulario | true = código del correo
  const returnTo = safeReturnTo();

  if (isAuthenticated || authError) return <Navigate to={returnTo} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = checkNewPassword(password, confirmPassword);
    setError(problem);
    if (problem) return;
    setLoading(true);
    try {
      const result = await authClient.register({ email, password });
      if (result.needsVerification) {
        setVerifying(true);
        setLoading(false);
      }
      // Sin verificación pendiente la sesión ya está abierta: AuthContext lleva a la app.
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (verifying) return <VerifyEmail email={email} />;

  return (
    <AuthLayout
      icon={UserPlus}
      title={t("Create your account")}
      subtitle={t("Sign up to get started")}
      footer={
        <>
          {t("Already have an account?")}{" "}
          <Link to={loginLink(returnTo)} className="text-primary font-medium hover:underline">
            {t("Log in")}
          </Link>
        </>
      }
    >
      <ProviderLogin returnTo={returnTo} disabled={loading} onError={setError} />
      <AuthMessage>{error}</AuthMessage>

      <form onSubmit={handleSubmit} className="space-y-4">
        <EmailField value={email} onChange={setEmail} />
        <PasswordField id="password" label="Password" autoComplete="new-password" value={password} onChange={setPassword} hint={PASSWORD_HINT} />
        <PasswordField id="confirm" label="Confirm Password" autoComplete="new-password" value={confirmPassword} onChange={setConfirmPassword} />
        <SubmitButton busy={loading} label="Create account" busyLabel="Creating account..." />
      </form>
    </AuthLayout>
  );
}

// Segundo paso: escribir el código de 6 cifras que llegó al correo.
function VerifyEmail({ email }) {
  const { t } = useLanguage();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [wait, setWait] = useState(RESEND_WAIT_S);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async () => {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      await authClient.verifyOtp({ email, otpCode: code }); // abre la sesión: AuthContext lleva a la app
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  const resend = async () => {
    setError("");
    setNotice("");
    try {
      await authClient.resendOtp(email);
      setNotice("Check your email for the new code.");
      setWait(RESEND_WAIT_S);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AuthLayout icon={Mail} title={t("Verify your email")} subtitle={t("We sent a code to {email}", { email })}>
      <AuthMessage>{error}</AuthMessage>
      <AuthMessage tone="ok">{notice}</AuthMessage>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length === 6) verify();
        }}
      >
        <div className="flex justify-center mb-6">
          <InputOTP maxLength={6} value={code} onChange={setCode} autoFocus autoComplete="one-time-code" aria-label={t("Verification code")}>
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <InputOTPSlot key={index} index={index} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <SubmitButton busy={loading} disabled={code.length < 6} label="Verify" busyLabel="Verifying..." />
      </form>
      <p className="text-center text-sm text-muted-foreground mt-4">
        {t("Didn't receive the code?")}{" "}
        <button type="button" onClick={resend} disabled={wait > 0} className="min-h-11 text-primary font-medium hover:underline disabled:no-underline disabled:text-muted-foreground">
          {wait > 0 ? t("Resend in {seconds} s", { seconds: wait }) : t("Resend")}
        </button>
      </p>
    </AuthLayout>
  );
}
