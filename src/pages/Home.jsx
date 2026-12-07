import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Download, MapPin } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PhoneMockup from "@/components/PhoneMockup";
import DesktopDemo from "@/components/marketing/DesktopDemo";
import PanamaStoresMap from "@/components/PanamaStoresMap";
import BrandPhoto from "@/components/brand/BrandPhoto";
import { hasBrandPhoto } from "@/lib/brandPhotos";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/api/supabaseClient";
import { SUPABASE_CONFIGURED, SUPABASE_URL } from "@/lib/env";
import { isTrustedReleaseUrl } from "@/lib/trustedReleaseUrl";

// Landing pública en siete secciones: 1 encabezado (Navbar), 2 hero, 3 demostración del producto,
// 4 funciones, 5 cómo funciona, 6 confianza y preguntas frecuentes, 7 CTA final y pie (Footer).
// Los textos son los que ya tenía la página; solo se reorganizaron y se consolidaron los duplicados.

const HERO_PHOTO = "hero-shop-owner-wide";

export default function Home() {
  const { language } = useLanguage();
  const es = language === "es";
  const { hash } = useLocation();
  const installRef = useRef(null);
  const [mapOpen, setMapOpen] = useState(false);
  const heroPhoto = hasBrandPhoto(HERO_PHOTO);

  // The APK button only appears when an actual published release exists in Supabase.
  // (Consulta idéntica a la original: no se cambia el contrato de datos en la remodelación.)
  const { data: androidRelease } = useQuery({
    queryKey: ["public-android-release"],
    enabled: SUPABASE_CONFIGURED,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("app_releases")
        .select("version_name, version_code, apk_url, notes_es, notes_en, created_at")
        .eq("platform", "android")
        .eq("published", true)
        .order("version_code", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const hasTrustedApk = Boolean(
    androidRelease?.apk_url && isTrustedReleaseUrl(androidRelease.apk_url, SUPABASE_URL)
  );

  // El enlace #instalar-android abre la pregunta de instalación.
  useEffect(() => {
    if (hash === "#instalar-android" && installRef.current) installRef.current.open = true;
  }, [hash]);

  const features = [
    {
      title: es ? "Clientes organizados" : "Organized customers",
      text: es
        ? "Guarda datos de contacto, saldos y estados de cuenta. Identifica fácilmente a quién debes cobrar."
        : "Keep contact details, balances, and account status in one place. Quickly see who needs to pay.",
    },
    {
      title: es ? "Fiados y abonos" : "Credit and payments",
      text: es
        ? "Registra deudas, fechas de vencimiento y pagos parciales. FIA'O aplica los abonos a los fiados más antiguos primero."
        : "Record debts, due dates, and partial payments. FIA'O applies payments to the oldest credit first.",
    },
    {
      title: es ? "Inventario y ventas fiadas" : "Inventory and credit sales",
      text: es
        ? "Controla productos, precios y existencias, y recibe avisos de poco stock. Al vender fiado, selecciona al cliente y los productos: FIA'O registra la deuda y descuenta las existencias."
        : "Track products, prices, and stock, and get low-stock alerts. For a credit sale, choose the customer and products: FIA'O records the debt and deducts the stock.",
    },
    {
      title: es ? "Informes y recordatorios por WhatsApp" : "Reports and WhatsApp reminders",
      text: es
        ? "Consulta movimientos y resultados por período, y exporta tus informes a Excel o PDF. Prepara un mensaje de cobro para revisarlo y enviarlo tú mismo desde WhatsApp."
        : "Review movements and results by period, and export reports to Excel or PDF. Prepare a collection message to review and send yourself from WhatsApp.",
    },
  ];

  const steps = [
    {
      title: es ? "Configura tu negocio" : "Set up your business",
      text: es ? "Agrega el nombre del comercio, tus datos y las reglas de crédito que usarás." : "Add your business name, details, and the credit rules you will use.",
    },
    {
      title: es ? "Registra clientes y productos" : "Add customers and products",
      text: es ? "Crea tu lista de clientes y, si lo necesitas, tu inventario con precios y existencias." : "Create your customer list and, if needed, your inventory with prices and stock.",
    },
    {
      title: es ? "Anota fiados y abonos" : "Record credit and payments",
      text: es ? "Registra cada movimiento para mantener los saldos actualizados, sin depender de la libreta." : "Record each movement to keep balances up to date, without relying on a paper notebook.",
    },
    {
      title: es ? "Revisa cómo va tu negocio" : "Review how your business is doing",
      text: es ? "Consulta el panel, los vencimientos y los informes para decidir a quién cobrar y qué reponer." : "Use the dashboard, due dates, and reports to decide who to collect from and what to restock.",
    },
  ];

  const faqs = [
    {
      q: es ? "¿Qué puedo administrar con FIA'O?" : "What can I manage with FIA'O?",
      a: es
        ? "Clientes, fiados, abonos, saldos, vencimientos, inventario, ventas fiadas desde inventario e informes, todo desde un mismo lugar."
        : "Customers, credit, payments, balances, due dates, inventory, credit sales from inventory, and reports, all in one place.",
    },
    {
      q: es ? "¿En qué moneda se registran los importes?" : "Which currency are amounts recorded in?",
      a: es ? "En balboas (B/.). Las fechas usan la zona horaria de Panamá." : "In balboas (B/.). Dates use Panama's time zone.",
    },
    {
      q: es ? "¿FIA'O envía los mensajes de WhatsApp automáticamente?" : "Does FIA'O send WhatsApp messages automatically?",
      a: es
        ? "No. FIA'O prepara el mensaje de cobro, tú lo revisas y decides si lo envías desde WhatsApp."
        : "No. FIA'O prepares the collection message; you review it and decide whether to send it from WhatsApp.",
    },
    {
      q: es ? "¿Necesito internet para usar FIA'O?" : "Do I need internet to use FIA'O?",
      a: es
        ? "La versión web necesita conexión a internet. La app Android conserva tus datos en el teléfono y permite registrar cambios sin conexión; se sincronizan cuando vuelve la señal y, si hay un conflicto, puedes revisarlo."
        : "The web version needs an internet connection. The Android app keeps your data on the phone and lets you record changes offline; they sync when the signal returns, and you can review any conflict.",
    },
    {
      q: es ? "¿Puedo sacar mis informes?" : "Can I export my reports?",
      a: es ? "Sí. Los informes pueden exportarse en formato Excel y PDF." : "Yes. Reports can be exported to Excel and PDF.",
    },
    {
      q: es ? "¿Qué reglas de crédito puedo configurar?" : "Which credit rules can I configure?",
      a: es
        ? "Puedes definir un límite por cliente, los días de vencimiento y, si lo deseas, el bloqueo automático de nuevos fiados cuando hay deuda vencida. Los pagos se aplican siempre a los fiados más antiguos."
        : "You can set a per-customer limit, the due days, and, if you wish, automatic blocking of new credit when a debt is overdue. Payments are always applied to the oldest credit first.",
    },
  ];

  const installSteps = es
    ? [
        "Pulsa «Descargar APK» en el último bloque de esta página (solo aparece cuando hay una versión publicada).",
        "Cuando termine, abre el archivo descargado.",
        "Si Android lo solicita, permite instalar la aplicación desde ese origen y confirma.",
      ]
    : [
        "Tap “Download APK” in the last block of this page (it only appears when a version is published).",
        "When it finishes, open the downloaded file.",
        "If Android asks, allow installing the app from that source and confirm.",
      ];

  return (
    <div className="fx-site">
      <Navbar />
      <main className="flex-1">
        {/* 2. Hero */}
        <section id="inicio" className="fx-section">
          <div className="fx-container grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <h1 className="fx-display text-balance">
                {es ? (
                  <>Tus <span className="fx-marker">fiados, clientes e inventario</span>, bajo control.</>
                ) : (
                  <>Your <span className="fx-marker">credit, customers, and inventory</span>, under control.</>
                )}
              </h1>
              <p className="fx-body fx-measure mt-5 text-lg" style={{ color: "var(--fiao-text-secondary)" }}>
                {es
                  ? "FIA'O reemplaza la libreta de fiados con una herramienta clara para registrar deudas, abonos, saldos, vencimientos, productos e informes."
                  : "FIA'O replaces the paper credit notebook with a clear tool to record debts, payments, balances, due dates, products, and reports."}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                <Link to="/register" className="fx-btn fx-btn--primary fx-btn--lg">{es ? "Crea tu cuenta" : "Create your account"}</Link>
                <Link to="#producto" className="fx-link">{es ? "Conoce FIA'O" : "Explore FIA'O"}</Link>
              </div>
            </div>
            <div>
              <BrandPhoto name={HERO_PHOTO} ratio="4 / 3" sizes="(min-width: 1024px) 45vw, 100vw" priority fallback={<PhoneMockup />} />
            </div>
          </div>
        </section>

        {/* 3. Demostración del producto */}
        <section id="producto" className="fx-section fx-section--surface">
          <div className="fx-container">
            <div className="max-w-2xl">
              <h2 className="fx-h2 text-balance">
                {es ? "Lleva las cuentas de tu negocio con más claridad" : "Keep your business accounts clearer"}
              </h2>
              <p className="fx-body mt-3" style={{ color: "var(--fiao-text-secondary)" }}>
                {es
                  ? "Desde un solo lugar puedes ver quién debe, qué se ha abonado, qué está vencido y qué productos necesitan reposición."
                  : "From one place you can see who owes, what has been paid, what is overdue, and which products need restocking."}
              </p>
            </div>
            <div className={`mt-10 grid grid-cols-[minmax(0,1fr)] items-start gap-8 ${heroPhoto ? "lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]" : ""}`}>
              <DesktopDemo />
              {heroPhoto && (
                <figure className="m-0">
                  <PhoneMockup />
                  <figcaption className="fx-caption mt-3 text-center fx-text-faint">
                    {es ? "Inicio de la app Android. Datos de demostración." : "Android app home. Demo data."}
                  </figcaption>
                </figure>
              )}
            </div>
          </div>
        </section>

        {/* 4. Funciones principales */}
        <section id="funciones" className="fx-section">
          <div className="fx-container">
            <h2 className="fx-h2">{es ? "Funciones" : "Features"}</h2>
            <div className="mt-8 grid gap-x-10 gap-y-9 sm:grid-cols-2">
              {features.map((feature) => (
                <div key={feature.title} className="fx-feature">
                  <h3 className="fx-h3">{feature.title}</h3>
                  <p className="fx-body mt-2" style={{ color: "var(--fiao-text-secondary)" }}>{feature.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Cómo funciona */}
        <section id="como-funciona" className="fx-section fx-section--surface">
          <div className="fx-container grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <h2 className="fx-h2 text-balance">{es ? "Así funciona FIA'O" : "How FIA'O works"}</h2>
              <p className="fx-body mt-3" style={{ color: "var(--fiao-text-secondary)" }}>
                {es ? "Empieza con lo básico y avanza a tu ritmo." : "Start with the basics and move at your own pace."}
              </p>
            </div>
            <ol className="fx-steps">
              {steps.map((step) => (
                <li key={step.title}>
                  <div>
                    <h3 className="fx-h3">{step.title}</h3>
                    <p className="fx-body mt-1" style={{ color: "var(--fiao-text-secondary)" }}>{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Confianza y preguntas frecuentes */}
        <section id="preguntas" className="fx-section">
          <div className="fx-container max-w-3xl">
            <h2 className="fx-h2">{es ? "Preguntas frecuentes" : "Frequently asked questions"}</h2>
            <div className="mt-6">
              {faqs.map((item) => (
                <details key={item.q} className="fx-faq">
                  <summary>
                    <span>{item.q}</span>
                    <ChevronDown className="h-5 w-5" aria-hidden="true" />
                  </summary>
                  <p className="fx-faq__body">{item.a}</p>
                </details>
              ))}
              <details id="instalar-android" ref={installRef} className="fx-faq">
                <summary>
                  <span>{es ? "¿Cómo instalo la app Android?" : "How do I install the Android app?"}</span>
                  <ChevronDown className="h-5 w-5" aria-hidden="true" />
                </summary>
                <div className="fx-faq__body">
                  <ol className="list-decimal space-y-1.5 pl-5">
                    {installSteps.map((step) => <li key={step}>{step}</li>)}
                  </ol>
                  <p className="mt-3 font-semibold" style={{ color: "var(--fiao-text-primary)" }}>
                    {es ? "Instala únicamente APK distribuidos mediante enlaces oficiales de FIA'O." : "Only install APKs distributed through official FIA'O links."}
                  </p>
                </div>
              </details>
            </div>

            {/* Mapa de demostración: se conserva, pero ya no encabeza la página y solo se carga si se abre. */}
            <div className="mt-12 pt-6" style={{ borderTop: "1px solid var(--fiao-border-panel)" }}>
              <button
                type="button"
                className="fx-btn fx-btn--secondary"
                aria-expanded={mapOpen}
                aria-controls="fx-demo-map"
                onClick={() => setMapOpen(!mapOpen)}
              >
                <MapPin className="h-4 w-4" aria-hidden="true" />
                {mapOpen ? (es ? "Ocultar mapa de demostración" : "Hide demo map") : (es ? "Ver mapa de demostración" : "View demo map")}
              </button>
              <p className="fx-caption mt-2 fx-text-faint">
                {es ? "Puntos ilustrativos: no son comercios ni sucursales verificados." : "Illustrative points: not verified businesses or branches."}
              </p>
              {mapOpen && (
                <div id="fx-demo-map" className="mt-4 overflow-hidden" style={{ backgroundColor: "#B91C1C", borderRadius: "12px", paddingTop: "2.5rem" }}>
                  <PanamaStoresMap />
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 7. CTA final (el pie va en <Footer />) */}
        <section id="android" className="fx-section fx-section--surface">
          <div className="fx-container max-w-3xl text-center">
            <h2 className="fx-h2 text-balance">{es ? "Haz que cada cuenta esté en su lugar" : "Put every account in its place"}</h2>
            <p className="fx-body mx-auto mt-3 fx-measure" style={{ color: "var(--fiao-text-secondary)" }}>
              {es
                ? "Crea tu cuenta, configura tu negocio y empieza a registrar clientes, fiados y abonos en minutos."
                : "Create your account, set up your business, and start recording customers, credit, and payments in minutes."}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
              <Link to="/register" className="fx-btn fx-btn--primary fx-btn--lg">{es ? "Comenzar con FIA'O" : "Get started with FIA'O"}</Link>
              <Link to="/login" className="fx-link">{es ? "Iniciar sesión" : "Sign in"}</Link>
            </div>

            {hasTrustedApk && (
              <div className="mx-auto mt-10 max-w-md pt-6 text-left" style={{ borderTop: "1px solid var(--fiao-border-panel)" }}>
                <p className="fx-label">{es ? "App para Android" : "Android app"}</p>
                <p className="fx-small mt-1 fx-text-secondary">
                  {es ? "Última versión publicada" : "Latest published version"}: <strong>{androidRelease.version_name}</strong>
                </p>
                <a href={androidRelease.apk_url} target="_blank" rel="noopener noreferrer" className="fx-btn fx-btn--secondary mt-3">
                  <Download className="h-4 w-4" aria-hidden="true" />
                  {es ? "Descargar APK" : "Download APK"}
                </a>
                <p className="fx-caption mt-3 fx-text-faint">
                  {es
                    ? "Instala únicamente APK distribuidos mediante enlaces oficiales de FIA'O. Android puede pedirte confirmación antes de instalar."
                    : "Only install APKs distributed through official FIA'O links. Android may ask you to confirm before installing."}
                </p>
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
