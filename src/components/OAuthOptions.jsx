import React from "react";
import { Loader2 } from "lucide-react";
import GoogleIcon from "@/components/GoogleIcon";
import { useLanguage } from "@/contexts/LanguageContext";

// Solo Google (y el correo, que va en el formulario). Facebook se quitó: Meta exige verificar un negocio para abrirlo a clientes.
export const PROVIDERS = [{ id: "google", name: "Google", Icon: GoogleIcon }];

// active = ids activos en Supabase, o null mientras se averigua (se guarda el sitio para que el formulario no salte).
export default function OAuthOptions({ active, onSelect, loadingProvider = null }) {
  const { t, language } = useLanguage();
  const es = language === "es";
  const actionLabel = es ? "Continuar con" : t("Continue with");
  const providers = PROVIDERS.filter((provider) => active?.includes(provider.id));

  return (
    <section className="mb-5" aria-label={es ? "Métodos de acceso" : t("Sign-in methods")} aria-busy={!active}>
      <p className="mb-3 text-center text-xs font-semibold text-muted-foreground">
        {es ? "Continúa con" : t("Continue with")}
      </p>
      <div className={`grid gap-2.5 ${providers.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {!active && <span aria-hidden="true" className="oauth-provider-button min-h-11 rounded-xl border opacity-50" />}
        {providers.map((provider) => {
          const busy = loadingProvider === provider.id;
          const disabled = Boolean(loadingProvider);
          return (
            <button
              key={provider.id}
              type="button"
              onClick={() => onSelect(provider.id)}
              disabled={disabled}
              aria-busy={busy}
              className="oauth-provider-button inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold opacity-100 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm active:translate-y-0 active:scale-[0.99] disabled:cursor-wait disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <provider.Icon className="h-5 w-5 shrink-0" />}
              <span><span className="sr-only">{actionLabel} </span>{provider.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
