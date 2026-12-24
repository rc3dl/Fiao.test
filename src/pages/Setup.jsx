import { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { fetchSettings, LEDGER_KEYS } from "@/api/creditApi";
import { completeSetup } from "@/api/setupApi";
import { userToForm, settingsToForm, validateSetup, isProfileComplete, setupReturnPath } from "@/lib/settings";
import { User, Store, Phone, IdCard } from "lucide-react";
import { LocationFields, RulesFields } from "@/components/profile/StoreFields";
import IconField from "@/components/shared/IconField";
import Logo from "@/components/shared/Logo";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import { muted } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";

// Pantalla que aparece después de iniciar sesión cuando todavía falta información del negocio.
export default function Setup() {
  const { t } = useLanguage();
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });

  const [infoDraft, setInfoDraft] = useState(null);
  const [rulesDraft, setRulesDraft] = useState(null);
  const [error, setError] = useState("");
  const from = setupReturnPath(location.state?.from);

  const info = infoDraft ?? userToForm(user);
  // Sin haber leído las reglas guardadas no se puede guardar: se escribirían encima las de fábrica.
  // (Una cuenta nueva sí las recibe: fetchSettings devuelve los valores por defecto cuando no hay perfil.)
  const rules = rulesDraft ?? (settingsQuery.data ? settingsToForm(settingsQuery.data) : null);

  const save = useMutation({
    mutationFn: completeSetup,
    onSuccess: async (_, values) => {
      LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      await refreshUser(values); // con el perfil completo, el <Navigate> de abajo lleva a la página pedida
    },
    onError: (e) => setError(e.message),
  });

  // Quien ya tiene todo completo no tiene nada que hacer aquí.
  if (isProfileComplete(user)) return <Navigate to={from} replace />;

  const onInfo = (e) => {
    setInfoDraft({ ...info, [e.target.name]: e.target.value });
    setError("");
  };
  const onRules = (e) => {
    setRulesDraft({ ...rules, [e.target.name]: e.target.value });
    setError("");
  };

  const submit = (e) => {
    e.preventDefault();
    setError("");
    const result = validateSetup(info, rules);
    if (result.error) return setError(result.error);
    save.mutate(result.values);
  };

  const section = "mb-4 font-heading text-lg font-semibold";

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--page-bg)" }}>
      <header className="px-4" style={{ backgroundColor: "var(--cover)", paddingTop: "var(--sat, 0px)" }}>
        <div className="mx-auto flex h-16 max-w-2xl items-center">
          <Logo />
        </div>
      </header>
      <main>
        <div>
          <div className="mx-auto mt-7 max-w-2xl px-4 pb-10">
            <h1 className="font-heading text-[1.75rem] font-bold leading-tight tracking-tight">{t("Welcome to FIA'O")}</h1>
            <p className="mt-2 text-[0.9375rem] leading-relaxed" style={muted}>
              {t("Let's set up your store. It takes about a minute, and you can change everything later in Profile.")}
            </p>
            <p className="mb-5 mt-2 text-[0.8125rem] font-semibold">{t("* Required.")}</p>

            <form onSubmit={submit} className="sheet p-5 sm:p-7">
              <section className="pb-7">
                <h2 className={section}>{t("About you")}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <IconField icon={User} label={t("Your name *")} name="full_name" value={info.full_name} onChange={onInfo} placeholder="Graciela Moreno" aria-required="true" autoFocus />
                  <IconField icon={Phone} label={t("Phone")} name="phone" value={info.phone} onChange={onInfo} placeholder="6123-4567" inputMode="tel" />
                </div>
              </section>

              <section className="border-t py-7" style={{ borderColor: "var(--rule)" }}>
                <h2 className={section}>{t("Your store")}</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <IconField icon={Store} label={t("Store name *")} name="store_name" value={info.store_name} onChange={onInfo} placeholder="Minisúper Doña Chela" hint={t("Your customers will see it in the reminders you send them.")} aria-required="true" />
                  <IconField icon={IdCard} label={t("RUC / ID")} name="ruc" value={info.ruc} onChange={onInfo} placeholder={t("Optional")} />
                  <LocationFields form={info} onChange={onInfo} placeholder={t("Optional")} />
                </div>
              </section>

              <section className="border-t pt-7" style={{ borderColor: "var(--rule)" }}>
                <h2 className={section}>{t("Credit rules")}</h2>
                <QueryState query={settingsQuery} loading="Loading your rules..." failed="Could not load your rules:">
                  {rules && (
                    <RulesFields
                      form={rules}
                      onChange={onRules}
                      onAutoBlock={(value) => { setRulesDraft({ ...rules, auto_block: value }); setError(""); }}
                      limitHint="Customers can owe up to {amount} unless you set a different limit for them."
                      daysHint="How long customers have to pay each credit."
                    />
                  )}
                </QueryState>
              </section>

              <Note note={error ? { type: "error", text: error } : null} className="mt-6" />

              <button type="submit" disabled={save.isPending || !rules} className="btn btn-primary mt-6 w-full">
                {save.isPending ? t("Saving...") : t("Save and continue")}
              </button>
            </form>

            <p className="mt-3 text-center text-[0.8125rem] [overflow-wrap:anywhere]" style={muted}>
              {user?.email ? `${t("Signed in as {email}.", { email: user.email })} ` : ""}
              <button type="button" onClick={logout} className="btn btn-text">
                {t("Not you? Log out")}
              </button>
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
