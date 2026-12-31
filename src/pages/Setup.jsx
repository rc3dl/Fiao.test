import React, { useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { fetchSettings, LEDGER_KEYS } from "@/api/creditApi";
import { completeSetup } from "@/api/setupApi";
import { userToForm, settingsToForm, validateSetup, isProfileComplete, setupReturnPath } from "@/lib/settings";
import { User, Store, Phone, IdCard, ArrowRight } from "lucide-react";
import { LocationFields, RulesFields } from "@/components/profile/StoreFields";
import IconField from "@/components/shared/IconField";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import { useLanguage } from "@/contexts/LanguageContext";
import { clearStoreDraft, readStoreDraft } from "@/lib/storeDraft";
import Logo from "@/components/shared/Logo";
import { getDemoStoreName } from "@/components/home/landingTranslations.zh.js";

// Pantalla que aparece después de iniciar sesión cuando todavía falta información del negocio.
export default function Setup() {
  const { t, language } = useLanguage();
  const { user, logout, refreshUser } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });

  const [infoDraft, setInfoDraft] = useState(null);
  const [rulesDraft, setRulesDraft] = useState(null);
  const [error, setError] = useState("");
  const from = setupReturnPath(location.state?.from);

  // Si ya escribió el nombre de su tienda en la portada, sale puesto. Lo guardado en la cuenta manda.
  const saved = userToForm(user);
  const draft = readStoreDraft();
  const info = infoDraft ?? { ...saved, store_name: saved.store_name || draft.store_name || "", province: saved.province || draft.province || "" };
  // Sin haber leído las reglas guardadas no se puede guardar: se escribirían encima las de fábrica.
  // (Una cuenta nueva sí las recibe: fetchSettings devuelve los valores por defecto cuando no hay perfil.)
  const rules = rulesDraft ?? (settingsQuery.data ? settingsToForm(settingsQuery.data) : null);

  const save = useMutation({
    mutationFn: completeSetup,
    onSuccess: async (_, values) => {
      clearStoreDraft();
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

  const section = "font-bold text-lg mb-4";

  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-10" style={{ backgroundColor: "var(--page-bg)" }}>
      <div className="w-full max-w-2xl">
        <Logo className="h-9 mx-auto mb-8" />

        <form onSubmit={submit} className="rounded-[28px] p-5 sm:p-8" style={{ backgroundColor: "var(--surface)", boxShadow: "var(--shadow-card)" }}>
          <h1 className="font-bold text-2xl sm:text-3xl mb-2" style={{ color: "var(--text)", fontFamily: "var(--font-heading)" }}>
            {t("Welcome to FIA'O 👋")}
          </h1>
          <p className="text-sm mb-8" style={{ color: "var(--text-muted)" }}>
            {t("Let's set up your store. It takes about a minute, and you can change everything later in Profile.")}
          </p>

          <h2 className={section} style={{ color: "var(--text)" }}>
            {t("About you")}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            <IconField icon={User} label={t("Your name *")} name="full_name" value={info.full_name} onChange={onInfo} placeholder="Graciela Moreno" autoFocus />
            <IconField icon={Phone} label={t("Phone")} name="phone" value={info.phone} onChange={onInfo} placeholder="6123-4567" inputMode="tel" />
          </div>

          <h2 className={section} style={{ color: "var(--text)" }}>
            {t("Your store")}
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 mb-8">
            <IconField icon={Store} label={t("Store name *")} name="store_name" value={info.store_name} onChange={onInfo} placeholder={language.startsWith("zh") ? getDemoStoreName(language) : "Minisúper Doña Chela"} hint={t("Your customers will see it in the reminders you send them.")} />
            <IconField icon={IdCard} label={t("RUC / ID")} name="ruc" value={info.ruc} onChange={onInfo} placeholder={t("Optional")} />
            <LocationFields form={info} onChange={onInfo} placeholder={t("Optional")} />
          </div>

          <h2 className={section} style={{ color: "var(--text)" }}>
            {t("Credit rules")}
          </h2>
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

          <Note note={error ? { type: "error", text: error } : null} className="mt-6" />

          <button type="submit" disabled={save.isPending || !rules}
            className="w-full mt-6 inline-flex items-center justify-center gap-2 min-h-12 rounded-full font-bold text-[0.9375rem] text-white disabled:opacity-60"
            style={{ backgroundColor: "#B91C1C" }}>
            {save.isPending ? t("Saving...") : t("Save and continue")} {!save.isPending && <ArrowRight className="w-4 h-4" />}
          </button>

          <p className="text-xs text-center mt-4" style={{ color: "var(--text-muted)" }}>
            {t("* Required.")} {user?.email ? `${t("Signed in as {email}.", { email: user.email })} ` : ""}
            <button type="button" onClick={logout} className="min-h-11 font-semibold underline" style={{ color: "var(--accent-text)" }}>
              {t("Not you? Log out")}
            </button>
          </p>
        </form>
      </div>
    </main>
  );
}
