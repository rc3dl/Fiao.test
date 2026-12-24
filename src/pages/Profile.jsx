import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { LocationFields, RulesFields } from "@/components/profile/StoreFields";
import IconField from "@/components/shared/IconField";
import { cardStyle as card } from "@/components/shared/styles";
import Note from "@/components/shared/Note";
import QueryState from "@/components/shared/QueryState";
import Switch from "@/components/shared/Switch";
import { useAuth } from "@/contexts/AuthContext";
import { useTour } from "@/tour/TourProvider";
import { authClient } from "@/api/authClient";
import { fetchSettings, saveSettings, LEDGER_KEYS } from "@/api/creditApi";
import { userToForm, validateProfile, settingsToForm, validateSettings, isDirty } from "@/lib/settings";
import { User, Store, Mail, Phone, LogOut, Save, Shield, Globe, Wallet, Bell, Compass, IdCard } from "lucide-react";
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
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <div className="mx-auto w-full min-w-0 max-w-4xl px-4 sm:px-6 py-8">
          {/* Header */}
          <div className="flex items-center gap-4 mb-8">
            <div className="w-16 h-16 rounded-full flex items-center justify-center flex-shrink-0" style={{ backgroundColor: "#F9D103" }}>
              <span className="font-bold text-2xl" style={{ color: "var(--on-yellow)" }}>
                {(infoForm.full_name || user?.email || "M").charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <h1 className="text-white font-bold text-2xl leading-tight tracking-tight sm:text-3xl break-words">
                {infoForm.full_name || t("Merchant profile")}
              </h1>
              <p className="text-white text-sm break-all">{user?.email}</p>
            </div>
          </div>

          {/* Business information */}
          <form data-tour="profile-info" onSubmit={submitInfo} className="w-full min-w-0 max-w-full rounded-2xl p-6 mb-6" style={card}>
            <h2 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: "var(--text)" }}>
              <Store className="w-5 h-5" style={{ color: "var(--accent-text)" }} /> {t("Business information")}
            </h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <IconField icon={User} label={t("Full name")} name="full_name" value={infoForm.full_name} onChange={handleInfoChange} />
              <IconField icon={Store} label={t("Store name")} name="store_name" value={infoForm.store_name} onChange={handleInfoChange} hint={t("Appears in the reminders you send to your customers.")} />
              <IconField icon={Phone} label={t("Phone")} name="phone" value={infoForm.phone} onChange={handleInfoChange} inputMode="tel" />
              <IconField icon={IdCard} label={t("RUC / ID")} name="ruc" value={infoForm.ruc} onChange={handleInfoChange} />
              <LocationFields form={infoForm} onChange={handleInfoChange} />
            </div>
            <div className="flex flex-wrap items-center gap-3 mt-5">
              <button type="submit" disabled={saveInfo.isPending || !infoDirty}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-50"
                style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                <Save className="w-4 h-4" /> {saveInfo.isPending ? t("Saving...") : t("Save changes")}
              </button>
              {infoDirty && <span className="text-xs" style={{ color: "var(--text-muted)" }}>{t("You have unsaved changes.")}</span>}
            </div>
            <Note note={infoNote} className="mt-4" />
          </form>

          {/* Credit rules */}
          <form data-tour="profile-rules" onSubmit={submitRules} className="rounded-2xl p-6 mb-6" style={card}>
            <h2 className="font-bold text-lg mb-1 flex items-center gap-2" style={{ color: "var(--text)" }}>
              <Wallet className="w-5 h-5" style={{ color: "var(--accent-text)" }} /> {t("Credit rules")}
            </h2>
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
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-50"
                    style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                    <Save className="w-4 h-4" /> {saveRules.isPending ? t("Saving...") : t("Save rules")}
                  </button>
                  {rulesDirty && <span className="text-xs" style={{ color: "var(--text-muted)" }}>{t("You have unsaved changes.")}</span>}
                </div>
                <Note note={rulesNote} className="mt-4" />
              </>
              )}
            </QueryState>
          </form>

          {/* Account */}
          <div data-tour="profile-account" className="rounded-2xl p-6 mb-6" style={card}>
            <h2 className="font-bold text-lg mb-5 flex items-center gap-2" style={{ color: "var(--text)" }}>
              <Shield className="w-5 h-5" style={{ color: "var(--accent-text)" }} /> {t("Account")}
            </h2>
            <div>
              <SettingRow icon={Mail} title={t("Email")} value={user?.email} />
              <SettingRow icon={Globe} title={t("Language")} value={language === "es" ? "Español" : "English"} />
              <div className="flex items-center justify-between gap-3 py-3" style={{ borderTop: "1px solid var(--border-cream)" }}>
                <div className="flex items-center gap-3">
                  <Bell className="w-4 h-4 shrink-0" style={{ color: "var(--accent-text)" }} />
                  <div>
                    <span className="text-sm font-medium block" style={{ color: "var(--text)" }}>{t("Notifications")}</span>
                    <span className="text-xs block" style={{ color: "var(--text-muted)" }}>{t("Bell alerts for overdue accounts and low stock.")}</span>
                  </div>
                </div>
              <Switch checked={notificationsOn} onChange={(value) => toggleNotifications.mutate(value)} label={t("Notifications")} disabled={toggleNotifications.isPending || !settingsQuery.data} />
              </div>
              {toggleNotifications.isError && (
                <p role="alert" className="text-sm mt-2" style={{ color: "var(--bad-text)" }}>{t("Could not save:")} {t(toggleNotifications.error.message)}</p>
              )}
              <div className="flex items-center justify-between gap-3 py-3" style={{ borderTop: "1px solid var(--border-cream)" }}>
                <div className="flex items-center gap-3">
                  <Compass className="w-4 h-4 shrink-0" style={{ color: "var(--accent-text)" }} />
                  <div>
                    <span className="text-sm font-medium block" style={{ color: "var(--text)" }}>
                      {t("Guided tour")}
                    </span>
                    <span className="text-xs block" style={{ color: "var(--text-muted)" }}>
                      {t("A step-by-step walkthrough of every screen.")}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => tour.start("all")}
                  className="min-h-11 flex-shrink-0 whitespace-nowrap px-4 rounded-full text-sm font-semibold"
                  style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}
                >
                  {t("Start tour")}
                </button>
              </div>
            </div>
          </div>

          {/* Log out */}
          <div className="w-full min-w-0 max-w-full rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4" style={card}>
            <div>
              <h2 className="font-bold text-lg" style={{ color: "var(--text)" }}>{t("Close session")}</h2>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>{t("Sign out of your account on this device.")}</p>
            </div>
            <button onClick={logout} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold" style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
              <LogOut className="w-4 h-4" /> {t("Log out")}
            </button>
          </div>

          <div className="mt-6">
            <Link to="/dashboard" className="text-white text-sm font-medium">
              {t("← Back to dashboard")}
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function SettingRow({ icon: Icon, title, value }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3" style={{ borderTop: "1px solid var(--border-cream)" }}>
      <div className="flex min-w-0 items-center gap-3">
        <Icon className="w-4 h-4 shrink-0" style={{ color: "var(--accent-text)" }} />
        <span className="text-sm font-medium" style={{ color: "var(--text)" }}>{title}</span>
      </div>
      <span className="ml-auto min-w-0 max-w-full text-right text-sm [overflow-wrap:anywhere]" style={{ color: "var(--text-muted)" }}>{value}</span>
    </div>
  );
}
