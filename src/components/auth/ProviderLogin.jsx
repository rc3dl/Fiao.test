import { useState } from "react";
import { authClient } from "@/api/authClient";
import OAuthOptions from "@/components/OAuthOptions";
import { useLanguage } from "@/contexts/LanguageContext";

// Botones de Google, Apple, Facebook y Microsoft, con el separador "o con tu correo". Los usan Login y Register.
export default function ProviderLogin({ returnTo, disabled, onError }) {
  const { t } = useLanguage();
  const [provider, setProvider] = useState(null);

  const start = async (id) => {
    onError("");
    setProvider(id);
    try {
      await authClient.loginWithProvider(id, returnTo);
    } catch (error) {
      onError(error?.message || "Could not start sign-in. Try again.");
    } finally {
      setProvider(null);
    }
  };

  return (
    <>
      <OAuthOptions onSelect={start} loadingProvider={provider || (disabled ? "email" : null)} />
      <div className="relative mb-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-3 text-muted-foreground">{t("or with email")}</span>
        </div>
      </div>
    </>
  );
}
