import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BellRing, ChevronDown, CloudOff, Download, RefreshCw } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AppPhone from "@/components/home/AppPhone";
import DemoPage from "@/components/home/DemoPage";
import Features from "@/components/home/Features";
import StoreNotebook from "@/components/home/StoreNotebook";
import { useDemoLedger } from "@/components/home/useDemoLedger";
import BrandRing from "@/components/shared/BrandRing";
import { money } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";
import { fetchLatestAndroidRelease } from "@/api/releasesApi";
import { SUPABASE_CONFIGURED, SUPABASE_URL } from "@/lib/env";
import { isTrustedReleaseUrl } from "@/lib/trustedReleaseUrl";
import { getLandingCopy } from "@/components/home/landingTranslations.zh";

export default function Home() {
  const { language } = useLanguage();
  const es = language === "es";
  const copy = getLandingCopy(language);
  const demo = useDemoLedger(language);

  // The APK button only appears when an actual published release exists in Supabase.
  const { data: androidRelease, isLoading: releaseLoading, isError: releaseError } = useQuery({
    queryKey: ["public-android-release"],
    enabled: SUPABASE_CONFIGURED,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: fetchLatestAndroidRelease,
  });

  const hasTrustedApk = Boolean(
    androidRelease?.apk_url && isTrustedReleaseUrl(androidRelease.apk_url, SUPABASE_URL)
  );

  const steps = copy?.steps ?? (es
    ? [["Crea tu cuenta", "Con el nombre de tu negocio y tus reglas de crédito."], ["Agrega a tus clientes", "Solo hace falta el nombre."], ["Anota fiados y abonos", "En el momento, desde el teléfono o la computadora."], ["Mira a quién cobrar", "Primero los atrasados, después lo que vence hoy."]]
    : [["Create your account", "With your store's name and your credit rules."], ["Add your customers", "All you need is a name."], ["Record credit and payments", "Right away, from your phone or computer."], ["See who to collect from", "Overdue accounts first, then what is due today."]]);

  const androidPoints = copy
    ? copy.androidPoints.map((point, index) => ({ ...point, icon: [CloudOff, RefreshCw, BellRing][index] }))
    : (es
      ? [{ icon: CloudOff, title: "Sigue sin internet", text: "Consulta lo guardado y anota igual." }, { icon: RefreshCw, title: "Se pone al día", text: "Al volver la conexión envía lo pendiente, y te pregunta si algo no coincide." }, { icon: BellRing, title: "Te avisa", text: "De cuentas vencidas y productos por agotarse." }]
      : [{ icon: CloudOff, title: "Works offline", text: "Check saved data and keep recording." }, { icon: RefreshCw, title: "Catches up", text: "It sends what is pending when you reconnect, and asks if something doesn't match." }, { icon: BellRing, title: "Gives you a heads-up", text: "About overdue accounts and products running low." }]);

  const installSteps = copy?.installSteps ?? (es
    ? [["Descarga", "Pulsa «Descargar APK» y espera a que termine."], ["Abre el archivo", "Toca la notificación o búscalo en Archivos, dentro de Descargas."], ["Autoriza e instala", "Si Android lo pide, activa «Permitir desde esta fuente» y pulsa Instalar. Después puedes volver a desactivarlo."]]
    : [["Download", "Tap “Download APK” and wait for it to finish."], ["Open the file", "Tap the notification or find it in Files, under Downloads."], ["Allow and install", "If Android asks, enable “Allow from this source” and tap Install. You can turn it off again afterwards."]]);

  const faqs = copy?.faqs ?? (es
    ? [
        { q: "¿Qué puedo administrar con FIA'O?", a: "Puedes registrar clientes, controlar fiados y pagos, organizar productos e inventario, revisar alertas y consultar informes de la actividad de tu negocio." },
        { q: "¿Los recordatorios de WhatsApp se envían automáticamente?", a: "No. FIA'O prepara el mensaje con la información del cliente para que puedas revisarlo. Al abrir WhatsApp, tú decides si lo envías." },
        { q: "¿FIA'O funciona sin conexión a internet?", a: "La versión web necesita internet. La aplicación Android puede consultar datos guardados y registrar cambios sin conexión; cuando vuelve internet, intenta sincronizarlos. Si detecta un conflicto, puede pedirte que revises el cambio." },
        { q: "¿Puedo exportar mis informes?", a: "Sí. En la sección Informes puedes seleccionar un período y descargar los resultados en Excel o PDF." },
        { q: "¿Puedo establecer límites de crédito?", a: "Sí. Puedes configurar un límite general y límites por cliente. Cuando el bloqueo automático está activado, FIA'O impide registrar un nuevo fiado que supere el límite aplicable." }
      ]
    : [
        { q: "What can I manage with FIA'O?", a: "Register customers, track credit and payments, organize products and inventory, review alerts, and check reports about your business activity." },
        { q: "Are WhatsApp reminders sent automatically?", a: "No. FIA'O prepares a message with the customer's information for you to review. When WhatsApp opens, you decide whether to send it." },
        { q: "Does FIA'O work without an internet connection?", a: "The web version needs internet. The Android app can read saved data and record changes offline; when internet returns, it tries to sync them. If it detects a conflict, it may ask you to review the change." },
        { q: "Can I export my reports?", a: "Yes. In Reports, choose a period and download the results as an Excel or PDF file." },
        { q: "Can I set credit limits?", a: "Yes. You can configure a general limit and individual customer limits. When automatic blocking is on, FIA'O prevents a new credit entry that would exceed the applicable limit." }
      ]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "var(--page-bg)" }}>
      <Navbar />

      <main className="flex-1">
        <section id="inicio" className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-16 pt-10 sm:pt-14 lg:min-h-[44rem] lg:grid-cols-[minmax(0,1fr)_33rem] lg:gap-10 lg:py-10">
            <div className="text-center motion-safe:animate-[fiao-rise_500ms_cubic-bezier(0.23,1,0.32,1)_backwards] lg:text-left">
              <h1 className="mx-auto max-w-2xl text-balance text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-white sm:text-6xl lg:mx-0 lg:text-[4.1rem]">
                {copy ? <>{copy.heroPrefix} <span className="text-[#F9D103]">{copy.heroHighlight}</span>，{copy.heroSuffix}</> : es ? <>Tus <span className="text-[#F9D103]">fiados, clientes e inventario</span>, bajo control.</> : <>Your <span className="text-[#F9D103]">credit, customers, and inventory</span>, under control.</>}
              </h1>
              <p className="mx-auto mt-6 max-w-md text-lg leading-relaxed text-white lg:mx-0">
                {copy?.heroSubtitle ?? (es ? "La libreta de fiados de tu negocio, en el teléfono y en la computadora." : "Your store's credit notebook, on your phone and your computer.")}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link to="/register" className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full px-8 text-base font-bold" style={{ backgroundColor: "#F9D103", color: "var(--on-yellow)" }}>
                  {copy?.createAccount ?? (es ? "Crea tu cuenta" : "Create your account")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link to="#funciones" className="inline-flex min-h-[54px] items-center justify-center rounded-full border-2 border-white/70 px-7 text-base font-semibold text-white hover:bg-white/10">
                  {copy?.seeFeatures ?? (es ? "Mira qué hace" : "See what it does")}
                </Link>
              </div>
            </div>

            <div className="relative mx-auto flex w-full max-w-[22rem] flex-col items-center motion-safe:animate-[fiao-rise_500ms_cubic-bezier(0.23,1,0.32,1)_80ms_backwards] sm:max-w-[31rem] lg:mx-0 lg:block lg:h-[40rem]">
              <BrandRing size={600} className="-right-56 top-1 max-sm:!w-[440px] max-sm:-right-36 max-sm:top-24 sm:-right-40 lg:-right-60" />
              <div className="relative lg:absolute lg:right-0 lg:top-3">
                <AppPhone demo={demo} label={copy ? copy.phoneLabel(money(demo.overview.outstanding)) : es
                  ? `La app de FIA'O con datos de ejemplo: ${money(demo.overview.outstanding)} por cobrar y la lista de quién debe.`
                  : `The FIA'O app with sample data: ${money(demo.overview.outstanding)} to collect and the list of who owes.`} />
              </div>
              <DemoPage demo={demo} className="relative -mt-44 w-full lg:absolute lg:bottom-2 lg:left-0 lg:mt-0 lg:w-[20rem]" />
            </div>
          </div>
        </section>

        <section id="funciones" className="w-full scroll-mt-20" style={{ backgroundColor: "var(--white)" }}>
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
            <h2 className="mb-10 max-w-2xl px-2 text-3xl font-bold leading-tight tracking-tight sm:px-0 sm:text-5xl" style={{ color: "var(--text)" }}>
              {copy ? <>{copy.featurePrefix}<span className="fiao-marker">{copy.featureHighlight}</span></> : es ? <>La libreta de siempre, <span className="fiao-marker">sin sacar cuentas</span></> : <>The notebook you know, <span className="fiao-marker">minus the math</span></>}
            </h2>
            <Features demo={demo} />
          </div>
        </section>

        <section id="como-funciona" className="w-full scroll-mt-20" style={{ backgroundColor: "var(--surface-alt)" }}>
          <div className="mx-auto max-w-6xl px-6 py-14 sm:py-16">
            <h2 className="mb-10 text-3xl font-bold leading-tight tracking-tight sm:text-4xl" style={{ color: "var(--text)" }}>
              {copy?.howToStart ?? (es ? "Así se empieza" : "How to get started")}
            </h2>
            <ol className="grid gap-x-6 lg:grid-cols-4">
              {steps.map(([title, text], index) => (
                <li key={title} className="relative pb-8 pl-16 last:pb-0 lg:pb-0 lg:pl-0 lg:pr-4">
                  {index < steps.length - 1 && <span aria-hidden="true" className="absolute bottom-0 left-[1.45rem] top-12 border-l-2 border-dashed lg:bottom-auto lg:left-16 lg:right-[-0.75rem] lg:top-[1.4rem] lg:border-l-0 lg:border-t-2" style={{ borderColor: "var(--switch-off)" }} />}
                  <span aria-hidden="true" className="absolute left-0 top-0 flex h-12 w-12 items-center justify-center rounded-full text-lg font-extrabold lg:static" style={{ backgroundColor: "#F9D103", color: "#2D2926" }}>{index + 1}</span>
                  <h3 className="text-lg font-bold leading-snug lg:mt-5" style={{ color: "var(--text)" }}>{title}</h3>
                  <p className="mt-1 text-[0.9375rem] leading-relaxed" style={{ color: "var(--text-muted)" }}>{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="android" className="w-full scroll-mt-20 text-white" style={{ backgroundColor: "#2D2926" }}>
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr]">
            <div>
              <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
                {copy?.offlineTitle ?? (es ? "¿Se fue el internet? Sigue anotando." : "Internet down? Keep recording.")}
              </h2>
              <ul className="mt-9 space-y-6">
                {androidPoints.map(({ icon: Icon, title, text }) => (
                  <li key={title} className="flex gap-4">
                    <Icon className="mt-0.5 h-6 w-6 flex-shrink-0 text-[#F9D103]" aria-hidden="true" />
                    <span><strong className="block text-lg leading-snug">{title}</strong><span className="text-white/80">{text}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-sm text-white/75">{copy?.androidOnly ?? (es ? "Solo en la app Android. La versión web necesita internet." : "Android app only. The web version needs internet.")}</p>
            </div>

            <div id="instalar-android" className="fiao-stitch scroll-mt-28 rounded-[28px] p-8 sm:p-10" style={{ backgroundColor: "#FFFBEB", color: "#2D2926" }}>
              <h3 className="text-2xl font-bold">{copy?.androidTitle ?? (es ? "FIA'O para Android" : "FIA'O for Android")}</h3>
              {releaseLoading ? (
                <p className="mt-2" style={{ color: "#6B6357" }}>{copy?.checkingVersion ?? (es ? "Comprobando la versión disponible…" : "Checking the available version…")}</p>
              ) : hasTrustedApk ? (
                <>
                  <p className="mt-2" style={{ color: "#6B6357" }}>{copy?.version ?? (es ? "Versión" : "Version")} <strong>{androidRelease.version_name}</strong></p>
                  <a href={androidRelease.apk_url} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 font-bold" style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                    <Download className="h-4 w-4" aria-hidden="true" /> {copy?.downloadApk ?? (es ? "Descargar APK" : "Download APK")}
                  </a>
                  <ol className="mt-7 space-y-4">
                    {installSteps.map(([title, text], i) => (
                      <li key={title} className="flex gap-3 text-sm leading-relaxed">
                        <span aria-hidden="true" className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-[#F9D103] font-extrabold">{i + 1}</span>
                        <span><strong>{title}.</strong> {text}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-5 text-xs leading-relaxed" style={{ color: "#6B6357" }}>
                    {copy?.playProtect ?? (es ? "Descárgala solo desde esta página. No hace falta desactivar Play Protect." : "Only download it from this page. You don't need to disable Play Protect.")}
                  </p>
                </>
              ) : (
                <>
                  <p className="mt-2 leading-relaxed" style={{ color: "#6B6357" }}>
                    {releaseError
                      ? (copy?.releaseError ?? (es ? "No pudimos consultar el enlace en este momento." : "We couldn't check the download link right now."))
                      : (copy?.noRelease ?? (es ? "Todavía no hay una versión publicada. Cuando la haya, la descarga y sus pasos aparecerán aquí." : "There is no published version yet. When there is, the download and its steps will appear here."))}
                  </p>
                  <Link to="/contact" className="mt-6 inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-5 font-bold" style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}>
                    {copy?.askAvailability ?? (es ? "Consultar disponibilidad" : "Ask about availability")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        <section id="tu-tienda" className="w-full scroll-mt-20 overflow-hidden" style={{ backgroundColor: "#B91C1C" }}>
          <StoreNotebook />
        </section>

        <section id="preguntas" className="w-full scroll-mt-20" style={{ backgroundColor: "var(--surface-alt)" }}>
          <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-6 py-14 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
            <div>
              <h2 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl" style={{ color: "var(--text)" }}>
                {copy?.faqTitle ?? (es ? "Preguntas frecuentes" : "Frequently asked questions")}
              </h2>
            </div>

            <div className="space-y-3">
              {faqs.map((faq) => (
                <details key={faq.q} className="group rounded-2xl border px-5 [&_summary]:min-h-[3.75rem] [&>p]:pb-5" style={{ backgroundColor: "var(--white)", borderColor: "var(--border-cream)" }}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold" style={{ color: "var(--text)" }}>
                    <span>{faq.q}</span>
                    <ChevronDown className="h-5 w-5 flex-shrink-0 transition-transform duration-200 group-open:rotate-180" style={{ color: "var(--accent-text)" }} />
                  </summary>
                  <p className="max-w-3xl pr-8 text-[0.9375rem] leading-relaxed" style={{ color: "var(--text-muted)" }}>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="relative w-full overflow-hidden" style={{ backgroundColor: "#B91C1C" }}>
          <BrandRing size={460} className="-bottom-72 -right-24 sm:-bottom-52" />
          <div className="relative mx-auto max-w-6xl px-6 pb-40 pt-16 sm:py-24">
            <h2 className="max-w-xl text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl">
              {copy?.finalHeadline ?? (es ? "Haz que cada cuenta esté en su lugar" : "Keep every account in its place")}
            </h2>
            <Link to="/register" className="mt-8 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-full px-8 text-base font-bold" style={{ backgroundColor: "#FFFFFF", color: "#B91C1C" }}>
              {copy?.finalAction ?? (es ? "Crea tu cuenta" : "Create your account")} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
