import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LocationFields, RulesFields } from "@/components/profile/StoreFields";
import IconField from "@/components/shared/IconField";
import Note from "@/components/shared/Note";
import PageHeader from "@/components/shared/PageHeader";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { muted } from "@/components/shared/styles";
import { useAuth } from "@/contexts/AuthContext";
import { useTour } from "@/tour/TourProvider";
import { authClient } from "@/api/authClient";
import { fetchSettings, saveSettings, LEDGER_KEYS } from "@/api/creditApi";
import { userToForm, validateProfile, settingsToForm, validateSettings, isDirty } from "@/lib/settings";
import { User, Store, Phone, IdCard } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Profile() {
  const { t, language } = useLanguage();
  const tour = useTour();
  const { user, logout, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ["settings"], queryFn: fetchSettings });

  // "draft" = lo que el usuario está escribiendo (null = todavía no ha tocado nada).
  const [infoDraft, setInfoDraft] = useState(null);
  const [infoNote, setInfoNote] = useState(null);
  const [rulesDraft, setRulesDraft] = useState(null);
  const [rulesNote, setRulesNote] = useState(null);

  const infoSaved = userToForm(user);
  const infoForm = infoDraft ?? infoSaved;
  const rulesSaved = settingsQuery.data ? settingsToForm(settingsQuery.data) : null;
  const rulesForm = rulesDraft ?? rulesSaved;
  const infoDirty = isDirty(infoDraft, infoSaved);
  const rulesDirty = isDirty(rulesDraft, rulesSaved);

  const saveInfo = useMutation({
    mutationFn: (/** @type {Record<string, string>} */ values) =>
      authClient.updateMe(values),
    onSuccess: async (_, values) => {
      await refreshUser(values); // para que el nombre de la tienda se actualice en toda la web
      setInfoDraft(null);
      setInfoNote({ type: "ok", text: "Business information saved." });
    },
    onError: (e) => setInfoNote({ type: "error", text: e.message }),
  });

  const saveRules = useMutation({
    mutationFn: saveSettings,
    onSuccess: async () => {
      LEDGER_KEYS.forEach((key) => queryClient.invalidateQueries({ queryKey: key }));
      await queryClient.invalidateQueries({ queryKey: ["settings"] });
      setRulesDraft(null);
      setRulesNote({ type: "ok", text: "Credit rules saved." });
    },
    onError: (e) => setRulesNote({ type: "error", text: e.message }),
  });
  // Interruptor de la campana: se guarda al instante.
  const notificationsOn = settingsQuery.data?.notifications_enabled ?? true;
  const toggleNotifications = useMutation({
    mutationFn: (/** @type {boolean} */ value) => saveSettings({ notifications_enabled: value }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["settings"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]),
  });

  const handleInfoChange = (e) => {
    setInfoDraft({ ...infoForm, [e.target.name]: e.target.value });
    setInfoNote(null);
  };
  const handleRulesChange = (e) => {
    setRulesDraft({ ...rulesForm, [e.target.name]: e.target.value });
    setRulesNote(null);
  };

  const submitInfo = (e) => {
    e.preventDefault();
    setInfoNote(null);
    const result = validateProfile(infoForm);
    if (result.error) return setInfoNote({ type: "error", text: result.error });
    saveInfo.mutate(result.values);
  };
  const submitRules = (e) => {
    e.preventDefault();
    setRulesNote(null);
    const result = validateSettings(rulesForm);
    if (result.error) return setRulesNote({ type: "error", text: result.error });
    saveRules.mutate(result.values);
  };

  return (
    <>
      <PageHeader title={user?.store_name || user?.full_name || t("Merchant profile")}>
        <span className="[overflow-wrap:anywhere]">{user?.email}</span>
      </PageHeader>

      <form data-tour="profile-info" onSubmit={submitInfo}>
        <Section title={t("Business information")} description={t("Your name and your store's details.")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <IconField icon={User} label={t("Full name")} name="full_name" value={infoForm.full_name} onChange={handleInfoChange} />
            <IconField icon={Store} label={t("Store name")} name="store_name" value={infoForm.store_name} onChange={handleInfoChange} hint={t("Appears in the reminders you send to your customers.")} />
            <IconField icon={Phone} label={t("Phone")} name="phone" value={infoForm.phone} onChange={handleInfoChange} inputMode="tel" />
            <IconField icon={IdCard} label={t("RUC / ID")} name="ruc" value={infoForm.ruc} onChange={handleInfoChange} />
            <LocationFields form={infoForm} onChange={handleInfoChange} />
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" disabled={saveInfo.isPending || !infoDirty} className="btn btn-primary">
              {saveInfo.isPending ? t("Saving...") : t("Save changes")}
            </button>
            {infoDirty && <span className="text-[0.8125rem]" style={muted}>{t("You have unsaved changes.")}</span>}
          </div>
          <Note note={infoNote} className="mt-4" />
        </Section>
      </form>

      <form data-tour="profile-rules" onSubmit={submitRules}>
        <Section title={t("Credit rules")} description={t("These rules apply to all your customers when you register credit.")}>
          <QueryState query={settingsQuery} loading="Loading your rules..." failed="Could not load your rules:">
            {rulesForm && (
              <>
                <RulesFields
                  form={rulesForm}
                  onChange={handleRulesChange}
                  onAutoBlock={(value) => { setRulesDraft({ ...rulesForm, auto_block: value }); setRulesNote(null); }}
                  limitHint="Customers without their own limit can owe up to {amount}."
                  daysHint="Used when you register a credit without choosing a due date."
                />
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button type="submit" disabled={saveRules.isPending || !rulesDirty} className="btn btn-primary">
                    {saveRules.isPending ? t("Saving...") : t("Save rules")}
                  </button>
                  {rulesDirty && <span className="text-[0.8125rem]" style={muted}>{t("You have unsaved changes.")}</span>}
                </div>
                <Note note={rulesNote} className="mt-4" />
              </>
            )}
          </QueryState>
        </Section>
      </form>

      <div data-tour="profile-account">
        <Section title={t("Account")} description={t("Email, language, alerts and the guided tour.")}>
          <div className="ruled">
            <SettingRow title={t("Email")}>{user?.email}</SettingRow>
            <SettingRow title={t("Language")}>{language === "es" ? "Español" : "English"}</SettingRow>
            <SettingRow title={t("Notifications")} hint={t("Bell alerts for overdue accounts and low stock.")}>
              <Switch checked={notificationsOn} onChange={(value) => toggleNotifications.mutate(value)} label={t("Notifications")} disabled={toggleNotifications.isPending || !settingsQuery.data} />
            </SettingRow>
            {toggleNotifications.isError && (
              <p role="alert" className="py-2 text-sm font-medium" style={{ color: "var(--bad-text)" }}>{t("Could not save:")} {t(toggleNotifications.error.message)}</p>
            )}
            <SettingRow title={t("Guided tour")} hint={t("A step-by-step walkthrough of every screen.")}>
              <button type="button" onClick={() => tour.start("all")} className="btn btn-plain">{t("Start tour")}</button>
            </SettingRow>
          </div>
        </Section>
      </div>

      <Section title={t("Close session")} description={t("Sign out of your account on this device.")}>
        <button type="button" onClick={logout} className="btn btn-plain">{t("Log out")}</button>
      </Section>
    </>
  );
}

// Como en una pantalla de ajustes: en escritorio ancho, el nombre a la izquierda y los campos a la derecha.
function Section({ title, description, children }) {
  return (
    <section className="grid gap-x-12 gap-y-4 border-t py-7 lg:grid-cols-[minmax(0,15rem)_minmax(0,42rem)]" style={{ borderColor: "var(--rule)" }}>
      <div className="min-w-0">
        <h2 className="font-heading text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed" style={muted}>{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function SettingRow({ title, hint = "", children }) {
  return (
    <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-40">
        <span className="block text-sm font-semibold">{title}</span>
        {hint && <span className="block text-[0.8125rem]" style={muted}>{hint}</span>}
      </div>
      <div className="ml-auto min-w-0 max-w-full text-right text-sm [overflow-wrap:anywhere]" style={muted}>{children}</div>
    </div>
  );
}
