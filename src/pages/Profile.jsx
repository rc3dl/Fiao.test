import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { LocationFields, RulesFields } from "@/components/profile/StoreFields";
import IconField from "@/components/shared/IconField";
import PageHeading from "@/components/shared/PageHeading";
import { cardStyle as card, muted, plainButton, yellowButton } from "@/components/shared/styles";
import Note from "@/components/shared/Note";
import SaveNotebook from "@/components/shared/SaveNotebook";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { useAuth } from "@/contexts/AuthContext";
import FirstTip from "@/tour/FirstTip";
import { useTour } from "@/tour/TourProvider";
import { getHelpTexts } from "@/tour/helpTexts";
import { authClient } from "@/api/authClient";
import { fetchSettings, saveSettings, LEDGER_KEYS } from "@/api/creditApi";
import { userToForm, validateProfile, settingsToForm, validateSettings, isDirty } from "@/lib/settings";
import { User, Store, Phone, LogOut, IdCard } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";


export default function Profile() {
  const { t, language } = useLanguage();
  const tour = useTour();
  const helpTexts = getHelpTexts(language);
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
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-6 sm:px-6 sm:pt-8">
          <PageHeading title={infoSaved.store_name || t("Your store")} lead={infoSaved.full_name} />
          <FirstTip id="profile" className="mb-5" />
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
          {/* Business information */}
          <form data-tour="profile-info" onSubmit={submitInfo} className="min-w-0 rounded-[28px] p-5 sm:p-7" style={card}>
            <h2 className="mb-5 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Business information")}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <IconField icon={User} label={t("Full name")} name="full_name" value={infoForm.full_name} onChange={handleInfoChange} />
              <IconField icon={Store} label={t("Store name")} name="store_name" value={infoForm.store_name} onChange={handleInfoChange} hint={t("Appears in the reminders you send to your customers.")} />
              <IconField icon={Phone} label={t("Phone")} name="phone" value={infoForm.phone} onChange={handleInfoChange} inputMode="tel" />
              <IconField icon={IdCard} label={t("RUC / ID")} name="ruc" value={infoForm.ruc} onChange={handleInfoChange} />
              <LocationFields form={infoForm} onChange={handleInfoChange} />
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button type="submit" disabled={saveInfo.isPending || !infoDirty}
                className="inline-flex min-h-12 items-center rounded-full px-6 text-sm font-bold disabled:opacity-50"
                style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                {saveInfo.isPending ? t("Saving...") : t("Save changes")}
              </button>
              {infoDirty && <span className="text-xs" style={{ color: "var(--text-muted)" }}>{t("You have unsaved changes.")}</span>}
            </div>
            <Note note={infoNote} className="mt-4" />
          </form>

          {/* Credit rules */}
          <form data-tour="profile-rules" onSubmit={submitRules} className="min-w-0 rounded-[28px] p-5 sm:p-7" style={card}>
            <h2 className="mb-1 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Credit rules")}</h2>
            <p className="text-sm mb-5" style={{ color: "var(--text-muted)" }}>
              {t("These rules apply to all your customers when you register credit.")}
            </p>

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
                <div className="flex flex-wrap items-center gap-3 mt-5">
                  <button type="submit" disabled={saveRules.isPending || !rulesDirty}
                    className="inline-flex min-h-12 items-center rounded-full px-6 text-sm font-bold disabled:opacity-50"
                    style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                    {saveRules.isPending ? t("Saving...") : t("Save rules")}
                  </button>
                  {rulesDirty && <span className="text-xs" style={{ color: "var(--text-muted)" }}>{t("You have unsaved changes.")}</span>}
                </div>
                <Note note={rulesNote} className="mt-4" />
              </>
              )}
            </QueryState>
          </form>

          </div>

          <div className="min-w-0 space-y-5">
          {/* Cuenta y dispositivo: lo que no hace falta "guardar" */}
          <section data-tour="profile-account" className="min-w-0 rounded-[28px] p-5 sm:p-7" style={card}>
            <h2 className="mb-2 text-lg font-bold" style={{ color: "var(--text)" }}>{t("Account")}</h2>
            <div className="fiao-ruled">
              <p className="py-3 text-sm">
                <span className="block font-semibold" style={{ color: "var(--text)" }}>{t("Email")}</span>
                <span className="[overflow-wrap:anywhere]" style={muted}>{user?.email}</span>
              </p>
              <div className="flex items-center justify-between gap-3 py-3">
                <p className="min-w-0 text-sm">
                  <span className="block font-semibold" style={{ color: "var(--text)" }}>{t("Notifications")}</span>
                  <span style={muted}>{t("Bell alerts for overdue accounts and low stock.")}</span>
                </p>
                <Switch checked={notificationsOn} onChange={(value) => toggleNotifications.mutate(value)} label={t("Notifications")} disabled={toggleNotifications.isPending || !settingsQuery.data} />
              </div>
              {toggleNotifications.isError && (
                <p role="alert" className="py-3 text-sm" style={{ color: "var(--bad-text)" }}>{t("Could not save:")} {t(toggleNotifications.error.message)}</p>
              )}
              <div className="flex items-center justify-between gap-3 py-3">
                <p className="min-w-0 text-sm">
                  <span className="block font-semibold" style={{ color: "var(--text)" }}>{helpTexts.learn}</span>
                  <span style={muted}>{helpTexts.practiceAbout}</span>
                </p>
                <button type="button" onClick={() => tour.start("all")} className="min-h-11 flex-shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-bold" style={yellowButton}>{helpTexts.practice}</button>
              </div>
            </div>
            <button type="button" onClick={logout} className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full border text-sm font-bold" style={{ ...plainButton, color: "var(--bad-text)" }}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> {t("Log out")}
            </button>
          </section>
          <SaveNotebook />
          </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
