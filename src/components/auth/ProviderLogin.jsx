import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { authClient } from "@/api/authClient";
import { fetchActiveProviders, lastKnownProviders } from "@/api/authProviders";
import OAuthOptions, { PROVIDERS } from "@/components/OAuthOptions";
import { useLanguage } from "@/contexts/LanguageContext";

// Botones de los proveedores activos en Supabase, con el separador "o con tu correo". Los usan Login y Register.
// Si no hay ninguno queda solo el correo. Si no se pudo averiguar, se ofrece reintentar: puede haber cuentas sin contraseña.
export default function ProviderLogin({ returnTo, disabled, onError }) {
  const { t } = useLanguage();
  const [provider, setProvider] = useState(null);
  const { data, isError, isFetching, refetch } = useQuery({ queryKey: ["auth-providers"], queryFn: fetchActiveProviders, staleTime: Infinity, retry: false });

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

  const active = data ?? lastKnownProviders();
  const any = PROVIDERS.some(({ id }) => active?.includes(id));

  if (isError && !any) {
    return (
      <p className="mb-5 text-center text-sm text-muted-foreground">
        {t("Other ways to sign in could not be loaded.")}{" "}
        <button type="button" onClick={() => refetch()} disabled={isFetching} className="min-h-11 px-1 font-semibold underline underline-offset-4 disabled:opacity-60">{t("Try again")}</button>
      </p>
    );
  }
  if (active && !any) return null;

  return (
    <>
      <OAuthOptions active={active} onSelect={start} loadingProvider={provider || (disabled ? "email" : null)} />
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
