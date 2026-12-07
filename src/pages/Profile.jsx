import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useTour } from "@/tour/TourProvider";
import { base44 } from "@/api/authClient";
import { fetchSettings, saveSettings, LEDGER_KEYS } from "@/api/creditApi";
import { userToForm, validateProfile, settingsToForm, validateSettings, isDirty } from "@/lib/settings";
import { money, parseAmount } from "@/lib/credit";
import { User, Store, Mail, Phone, MapPin, LogOut, Save, Shield, Globe, Wallet, Clock, Bell, Compass } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
const card={backgroundColor:"var(--surface)",border:"1px solid var(--card-border)"};
function Note({note}){const{t}=useLanguage();if(!note)return null;const ok=note.type==="ok";return <p role={ok?"status":"alert"} className="text-sm rounded-xl px-3 py-2 mt-4" style={{backgroundColor:ok?"var(--ok-bg)":"var(--bad-bg)",color:ok?"var(--ok-text)":"var(--bad-text)"}}>{t(note.text)}</p>;}
export default function Profile(){
 const{t,language}=useLanguage();const tour=useTour();const{user,logout,refreshUser}=useAuth();const qc=useQueryClient();const settingsQuery=useQuery({queryKey:["settings"],queryFn:fetchSettings});
 const[infoDraft,setInfoDraft]=useState(null),[infoNote,setInfoNote]=useState(null),[rulesDraft,setRulesDraft]=useState(null),[rulesNote,setRulesNote]=useState(null);
 const infoSaved=userToForm(user),infoForm=infoDraft??infoSaved,rulesSaved=settingsQuery.data?settingsToForm(settingsQuery.data):null,rulesForm=rulesDraft??rulesSaved;
 const infoDirty=isDirty(infoDraft,infoSaved),rulesDirty=isDirty(rulesDraft,rulesSaved);
 const saveInfo=useMutation({mutationFn:(/** @type {Record<string,string>} */ values)=>base44.auth.updateMe(values),onSuccess:async()=>{await refreshUser();setInfoDraft(null);setInfoNote({type:"ok",text:"Business information saved."});},onError:e=>setInfoNote({type:"error",text:e.message})});
 const saveRules=useMutation({mutationFn:saveSettings,onSuccess:async()=>{LEDGER_KEYS.forEach(key=>qc.invalidateQueries({queryKey:key}));await qc.invalidateQueries({queryKey:["settings"]});setRulesDraft(null);setRulesNote({type:"ok",text:"Credit rules saved."});},onError:e=>setRulesNote({type:"error",text:e.message})});
 const notificationsOn=settingsQuery.data?.notifications_enabled??true;
 const toggleNotifications=useMutation({mutationFn:(/** @type {boolean} */v)=>saveSettings({notifications_enabled:v}),onSuccess:()=>Promise.all([qc.invalidateQueries({queryKey:["settings"]}),qc.invalidateQueries({queryKey:["dashboard"]})])});
 const handleInfo=e=>{setInfoDraft({...infoForm,[e.target.name]:e.target.value});setInfoNote(null);};
 const handleRules=e=>{setRulesDraft({...rulesForm,[e.target.name]:e.target.value});setRulesNote(null);};
 const submitInfo=e=>{e.preventDefault();setInfoNote(null);const r=validateProfile(infoForm);if(r.error)return setInfoNote({type:"error",text:r.error});saveInfo.mutate(r.values);};
 const submitRules=e=>{e.preventDefault();setRulesNote(null);const r=validateSettings(rulesForm);if(r.error)return setRulesNote({type:"error",text:r.error});saveRules.mutate(r.values);};
 const limitPreview=rulesForm?parseAmount(rulesForm.default_credit_limit):NaN;
 return <div className="min-h-screen flex flex-col" style={{backgroundColor:"var(--page-bg)"}}>
  <main className="flex-1"><div className="mx-auto w-full min-w-0 max-w-4xl px-4 sm:px-6 py-8">
   <header className="flex items-center gap-4 mb-8"><div className="w-14 h-14 rounded-full flex items-center justify-center shrink-0" style={{backgroundColor:"#F9D103",color:"var(--on-yellow)"}}><span className="font-bold text-2xl">{(infoForm.full_name||user?.email||"M").charAt(0).toUpperCase()}</span></div><div className="min-w-0"><h1 className="fx-h1 on-page">{infoForm.full_name||t("Merchant profile")}</h1><p className="fx-small on-page-muted">{user?.email}</p></div></header>
   <form data-tour="profile-info" onSubmit={submitInfo} className="w-full rounded-2xl p-6 mb-6 fx-panel" style={card}>
    <h2 className="fx-h3 mb-5 flex items-center gap-2"><Store className="w-5 h-5 fx-text-brand"/>{t("Business information")}</h2>
    <div className="grid sm:grid-cols-2 gap-4">
     <Field icon={User} label={t("Full name")} name="full_name" value={infoForm.full_name} onChange={handleInfo}/>
     <Field icon={Store} label={t("Store name")} name="store_name" value={infoForm.store_name} onChange={handleInfo} hint={t("Appears in the reminders you send to your customers.")}/>
     <Field icon={Phone} label={t("Phone")} name="phone" value={infoForm.phone} onChange={handleInfo} inputMode="tel"/>
     <Field icon={Mail} label={t("RUC / ID")} name="ruc" value={infoForm.ruc} onChange={handleInfo}/>
     <div className="sm:col-span-2 rounded-xl p-4" style={{backgroundColor:"var(--white)",border:"1px solid var(--border-cream)"}}>
      <div className="flex items-center gap-2 mb-1"><MapPin className="w-4 h-4 fx-text-brand"/><h3 className="text-sm font-semibold" style={{color:"var(--text)"}}>{language==="es"?"Ubicación de la tienda (opcional)":"Store location (optional)"}</h3></div>
      <p className="text-xs mb-4" style={{color:"var(--text-muted)"}}>{language==="es"?"Completa los datos que tengas para identificar dónde está tu tienda.":"Fill in whichever details you have to identify your store's location."}</p>
      <div className="grid sm:grid-cols-2 gap-4">
       <Field icon={MapPin} label={language==="es"?"Calle o avenida":"Street or avenue"} name="street" value={infoForm.street} onChange={handleInfo}/>
       <Field icon={MapPin} label="Corregimiento" name="corregimiento" value={infoForm.corregimiento} onChange={handleInfo}/>
       <Field icon={MapPin} label={language==="es"?"Distrito":"District"} name="district" value={infoForm.district} onChange={handleInfo}/>
       <Field icon={MapPin} label={language==="es"?"Provincia":"Province"} name="province" value={infoForm.province} onChange={handleInfo}/>
       <div className="sm:col-span-2"><Field icon={MapPin} label={language==="es"?"Local, plaza o referencia adicional":"Store, plaza or additional reference"} name="address_reference" value={infoForm.address_reference} onChange={handleInfo}/></div>
      </div>
     </div>
    </div>
    <div className="flex flex-wrap items-center gap-3 mt-5"><button type="submit" disabled={saveInfo.isPending||!infoDirty} className="fx-btn fx-btn--primary disabled:opacity-50"><Save className="w-4 h-4"/>{saveInfo.isPending?t("Saving..."):t("Save changes")}</button>{infoDirty&&<span className="text-xs" style={{color:"var(--text-muted)"}}>{t("You have unsaved changes.")}</span>}</div><Note note={infoNote}/>
   </form>
   <form data-tour="profile-rules" onSubmit={submitRules} className="rounded-2xl p-6 mb-6 fx-panel" style={card}>
    <h2 className="fx-h3 mb-1 flex items-center gap-2"><Wallet className="w-5 h-5 fx-text-brand"/>{t("Credit rules")}</h2><p className="text-sm mb-5" style={{color:"var(--text-muted)"}}>{t("These rules apply to all your customers when you register credit.")}</p>
    {settingsQuery.isLoading?<p className="text-sm py-4" style={{color:"var(--text-muted)"}}>{t("Loading your rules...")}</p>:settingsQuery.isError?<div className="py-2"><p className="text-sm mb-3" style={{color:"var(--bad-text)"}}>{t("Could not load your rules:")} {t(settingsQuery.error.message)}</p><button type="button" onClick={()=>settingsQuery.refetch()} className="fx-btn fx-btn--primary">{t("Try again")}</button></div>:<>
     <div className="grid sm:grid-cols-2 gap-4"><Field icon={Wallet} label={t("Default credit limit (B/.)")} name="default_credit_limit" value={rulesForm.default_credit_limit} onChange={handleRules} inputMode="decimal" hint={Number.isNaN(limitPreview)?t("Enter a number."):t(`Customers without their own limit can owe up to ${money(limitPreview)}.`)}/><Field icon={Clock} label={t("Days to pay")} name="default_due_days" value={rulesForm.default_due_days} onChange={handleRules} inputMode="numeric" hint={t("Used when you register a credit without choosing a due date.")}/></div>
     <SwitchRow title={t("Automatic blocking")} description={t("Stop new credit when it would take a customer over their limit.")} checked={rulesForm.auto_block} onChange={v=>{setRulesDraft({...rulesForm,auto_block:v});setRulesNote(null);}}/>
     <div className="flex flex-wrap items-center gap-3 mt-5"><button type="submit" disabled={saveRules.isPending||!rulesDirty} className="fx-btn fx-btn--primary disabled:opacity-50"><Save className="w-4 h-4"/>{saveRules.isPending?t("Saving..."):t("Save rules")}</button>{rulesDirty&&<span className="text-xs" style={{color:"var(--text-muted)"}}>{t("You have unsaved changes.")}</span>}</div><Note note={rulesNote}/>
    </>}
   </form>
   <section data-tour="profile-account" className="rounded-2xl p-6 mb-6 fx-panel" style={card}>
    <h2 className="fx-h3 mb-4 flex items-center gap-2"><Shield className="w-5 h-5 fx-text-brand"/>{t("Account")}</h2>
    <SettingRow icon={Mail} title={t("Email")} value={user?.email}/><SettingRow icon={Globe} title={t("Language")} value={language==="es"?"Español":"English"}/>
    <div className="flex items-center justify-between gap-3 py-3" style={{borderTop:"1px solid var(--border-cream)"}}><div className="flex items-center gap-3"><Bell className="w-4 h-4 fx-text-brand"/><div><span className="text-sm font-medium block" style={{color:"var(--text)"}}>{t("Notifications")}</span><span className="text-xs block" style={{color:"var(--text-faint)"}}>{t("Bell alerts for overdue accounts and low stock.")}</span></div></div><Switch checked={notificationsOn} disabled={toggleNotifications.isPending||!settingsQuery.data} onChange={()=>toggleNotifications.mutate(!notificationsOn)} label={t("Notifications")}/></div>
    {toggleNotifications.isError&&<p role="alert" className="text-sm mt-2" style={{color:"var(--bad-text)"}}>{t("Could not save:")} {toggleNotifications.error.message}</p>}
    <div className="flex items-center justify-between gap-3 py-3" style={{borderTop:"1px solid var(--border-cream)"}}><div className="flex items-center gap-3"><Compass className="w-4 h-4 fx-text-brand"/><div><span className="text-sm font-medium block" style={{color:"var(--text)"}}>{language==="es"?"Recorrido guiado":"Guided tour"}</span><span className="text-xs block" style={{color:"var(--text-faint)"}}>{language==="es"?"Una guía paso a paso por cada sección de FIA'O.":"A step-by-step walkthrough of every screen."}</span></div></div><button type="button" onClick={()=>tour.start("all")} className="fx-btn fx-btn--accent">{language==="es"?"Iniciar recorrido":"Start tour"}</button></div>
   </section>
   <section className="rounded-2xl p-6 fx-panel" style={card}><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="fx-h3">{t("Close session")}</h2><p className="text-sm mt-1" style={{color:"var(--text-muted)"}}>{t("Sign out of your account on this device.")}</p></div><button onClick={()=>logout(true)} className="fx-btn fx-btn--primary"><LogOut className="w-4 h-4"/>{t("Log out")}</button></div></section>
   <div className="mt-6"><Link to="/dashboard" className="fx-link text-sm">{t("← Back to dashboard")}</Link></div>
  </div></main>
 </div>;
}
function Field({icon:Icon,label,name,value,onChange,hint=undefined,inputMode=undefined}){return <label className="block min-w-0"><span className="text-xs font-semibold mb-1.5 block" style={{color:"var(--text-muted)"}}>{label}</span><div className="flex items-center gap-2 rounded-xl px-3 py-2.5" style={{backgroundColor:"var(--white)",border:"1px solid var(--border-cream)"}}><Icon className="w-4 h-4 shrink-0 fx-text-brand"/><input name={name} value={value??""} onChange={onChange} inputMode={inputMode} className="min-w-0 w-full flex-1 bg-transparent outline-none text-sm" style={{color:"var(--text)"}}/></div>{hint&&<span className="text-xs mt-1 block" style={{color:"var(--text-faint)"}}>{hint}</span>}</label>}
function Switch({checked,onChange,disabled=false,label}){return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={onChange} className="relative w-11 h-6 rounded-full shrink-0 disabled:opacity-50" style={{backgroundColor:checked?"#B91C1C":"var(--border-cream)"}}><span className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform" style={{transform:checked?"translateX(20px)":"translateX(0)"}}/></button>}
function SwitchRow({title,description,checked,onChange}){return <div className="flex items-start justify-between gap-3 mt-5 p-4 rounded-xl" style={{backgroundColor:"var(--white)",border:"1px solid var(--border-cream)"}}><div><p className="text-sm font-semibold" style={{color:"var(--text)"}}>{title}</p><p className="text-xs mt-0.5" style={{color:"var(--text-muted)"}}>{description}</p></div><Switch checked={checked} onChange={()=>onChange(!checked)} label={title}/></div>}
function SettingRow({icon:Icon,title,value}){return <div className="flex min-w-0 items-center justify-between gap-3 py-3" style={{borderTop:"1px solid var(--border-cream)"}}><div className="flex min-w-0 items-center gap-3"><Icon className="w-4 h-4 shrink-0 fx-text-brand"/><span className="text-sm font-medium" style={{color:"var(--text)"}}>{title}</span></div><span className="min-w-0 max-w-[58%] break-all text-right text-sm" style={{color:"var(--text-muted)"}}>{value}</span></div>}
