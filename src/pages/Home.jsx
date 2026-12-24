import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Download } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import NotebookDemo from "@/components/home/NotebookDemo";
import PanamaStoresMap from "@/components/PanamaStoresMap";
import { useLanguage } from "@/contexts/LanguageContext";
import { fetchLatestAndroidRelease } from "@/api/releasesApi";
import { SUPABASE_CONFIGURED, SUPABASE_URL } from "@/lib/env";
import { isTrustedReleaseUrl } from "@/lib/trustedReleaseUrl";

export default function Home() {
  const { language } = useLanguage();
  const es = language === "es";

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

  const features = es
    ? [
        { title: "Clientes organizados", text: "Guarda los datos de tus clientes, consulta sus saldos y revisa su historial de movimientos." },
        { title: "Fiados y abonos", text: "Registra nuevos fiados, pagos parciales o completos y fechas de vencimiento." },
        { title: "Inventario al día", text: "Controla productos, precios y existencias. Recibe avisos cuando un producto tenga poco stock." },
        { title: "Ventas fiadas desde inventario", text: "Selecciona al cliente y los productos: FIA'O registra la deuda y descuenta las existencias." },
        { title: "Recordatorios por WhatsApp", text: "Prepara un mensaje de cobro para revisarlo y enviarlo tú mismo desde WhatsApp." },
        { title: "Informes del negocio", text: "Consulta movimientos y resultados por período, y exporta tus informes a Excel o PDF." },
      ]
    : [
        { title: "Organized customers", text: "Save customer details, check balances, and review each customer's transaction history." },
        { title: "Credits and payments", text: "Register new credit, partial or full payments, and due dates." },
        { title: "Up-to-date inventory", text: "Track products, prices, and stock. Get alerts when an item is running low." },
        { title: "Credit sales from inventory", text: "Choose the customer and products: FIA'O records the debt and deducts the stock." },
        { title: "WhatsApp reminders", text: "Prepare a payment reminder, review it, and send it yourself through WhatsApp." },
        { title: "Business reports", text: "Review activity by period and export your reports to Excel or PDF." },
      ];

  const steps = es
    ? [
        { title: "Configura tu negocio", text: "Crea tu cuenta y define los datos y reglas básicas de crédito de tu comercio." },
        { title: "Agrega clientes y productos", text: "Registra a las personas a quienes les vendes fiado y organiza tu inventario." },
        { title: "Registra cada movimiento", text: "Anota fiados, abonos y ventas desde inventario para mantener los saldos actualizados." },
        { title: "Revisa cómo va tu negocio", text: "Consulta el panel, identifica cuentas vencidas y descarga informes cuando los necesites." },
      ]
    : [
        { title: "Set up your business", text: "Create your account and define your store details and basic credit rules." },
        { title: "Add customers and products", text: "Register the people you sell to on credit and organize your inventory." },
        { title: "Record every transaction", text: "Log credit, payments, and inventory sales to keep balances up to date." },
        { title: "Review your business", text: "Check your dashboard, identify overdue accounts, and download reports when needed." },
      ];

  const faqs = es
    ? [
        { q: "¿Qué puedo administrar con FIA'O?", a: "Puedes registrar clientes, controlar fiados y pagos, organizar productos e inventario, revisar alertas y consultar informes de la actividad de tu negocio." },
        { q: "¿Los recordatorios de WhatsApp se envían automáticamente?", a: "No. FIA'O prepara el mensaje con la información del cliente para que puedas revisarlo. Al abrir WhatsApp, tú decides si lo envías." },
        { q: "¿FIA'O funciona sin conexión a internet?", a: "La versión web necesita internet. La aplicación Android puede consultar datos guardados y registrar cambios sin conexión; cuando vuelve internet, intenta sincronizarlos. Si detecta un conflicto, puede pedirte que revises el cambio." },
        { q: "¿Puedo exportar mis informes?", a: "Sí. En la sección Informes puedes seleccionar un período y descargar los resultados en Excel o PDF." },
        { q: "¿Puedo establecer límites de crédito?", a: "Sí. Puedes configurar un límite general y límites por cliente. Cuando el bloqueo automático está activado, FIA'O impide registrar un nuevo fiado que supere el límite aplicable." },
      ]
    : [
        { q: "What can I manage with FIA'O?", a: "Register customers, track credit and payments, organize products and inventory, review alerts, and check reports about your business activity." },
        { q: "Are WhatsApp reminders sent automatically?", a: "No. FIA'O prepares a message with the customer's information for you to review. When WhatsApp opens, you decide whether to send it." },
        { q: "Does FIA'O work without an internet connection?", a: "The web version needs internet. The Android app can read saved data and record changes offline; when internet returns, it tries to sync them. If it detects a conflict, it may ask you to review the change." },
        { q: "Can I export my reports?", a: "Yes. In Reports, choose a period and download the results as an Excel or PDF file." },
        { q: "Can I set credit limits?", a: "Yes. You can configure a general limit and individual customer limits. When automatic blocking is on, FIA'O prevents a new credit entry that would exceed the applicable limit." },
      ];

  const androidPoints = es
    ? [
        "Consulta información guardada y registra cambios sin conexión.",
        "Sincroniza los cambios cuando vuelve internet y permite revisar posibles conflictos.",
        "Incluye avisos locales para cuentas vencidas y productos con poco stock, según tu configuración.",
      ]
    : [
        "Read saved information and record changes offline.",
        "Sync changes when internet returns and lets you review possible conflicts.",
        "Includes local alerts for overdue accounts and low-stock products, based on your settings.",
      ];

  const installSteps = es
    ? [
        { title: "Descarga FIA'O", text: "Pulsa «Descargar APK» aquí arriba y espera a que termine. El archivo se guarda normalmente en Descargas." },
        { title: "Abre el archivo", text: "Toca la notificación de descarga. Si ya desapareció, abre Archivos o Mis archivos, entra en Descargas y selecciona el archivo de FIA'O." },
        { title: "Autoriza e instala", text: "Si Android lo solicita, activa «Permitir desde esta fuente» para el navegador o la aplicación Archivos que abriste. Regresa, pulsa Instalar y espera." },
        { title: "Entra con tu cuenta", text: "Busca el icono de FIA'O e inicia sesión. Si activaste «Permitir desde esta fuente», puedes desactivarlo después desde los ajustes de Android." },
      ]
    : [
        { title: "Download FIA'O", text: "Tap “Download APK” above and wait for it to finish. The file is usually saved in Downloads." },
        { title: "Open the file", text: "Tap the download notification. If it has disappeared, open Files, go to Downloads, and select the FIA'O file." },
        { title: "Allow and install", text: "If Android asks, enable “Allow from this source” for the browser or Files app you used. Go back, tap Install, and wait." },
        { title: "Sign in", text: "Find the FIA'O icon in your apps and sign in. If you enabled “Allow from this source”, you can turn it off again in Android settings." },
      ];

  const wrap = "mx-auto max-w-6xl px-5 sm:px-6";
  const h2 = "font-heading text-[1.75rem] font-bold leading-tight tracking-tight sm:text-4xl";
  const soft = { color: "var(--text-muted)" };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        <section id="inicio" className="text-white" style={{ backgroundColor: "var(--cover)" }}>
          <div className={`${wrap} grid items-center gap-12 pb-16 pt-10 sm:pt-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:pb-24 lg:pt-20`}>
            <div>
              <h1 className="font-heading text-[2.5rem] font-bold leading-[1.08] tracking-[-0.03em] sm:text-6xl">
                {es ? "Tus fiados, clientes e inventario, bajo control." : "Your credit, customers, and inventory, under control."}
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed">
                {es
                  ? "Registra fiados y abonos, organiza tus clientes y productos, controla las existencias y consulta los resultados de tu negocio desde un solo lugar."
                  : "Record credit and payments, organize customers and products, track stock, and review your business activity in one place."}
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="btn btn-yellow !min-h-[52px] !px-6 !text-base">{es ? "Crea tu cuenta" : "Create your account"}</Link>
                <Link to="#como-funciona" className="btn !min-h-[52px] !px-6 !text-base hover:bg-white/10" style={{ borderColor: "rgba(255,255,255,0.6)", color: "#FFFFFF" }}>{es ? "Cómo funciona" : "How it works"}</Link>
              </div>
            </div>
            <NotebookDemo />
          </div>
        </section>

        <section id="funciones" className="scroll-mt-20">
          <div className={`${wrap} grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
            <div className="lg:sticky lg:top-28 lg:self-start">
              <h2 className={h2}>{es ? "Lleva las cuentas de tu negocio con más claridad" : "Keep your business records clear and organized"}</h2>
              <p className="mt-4 max-w-md leading-relaxed" style={soft}>
                {es
                  ? "Deja de buscar entre apuntes. Encuentra la información de tus clientes, los saldos pendientes y el inventario en las secciones que necesitas."
                  : "Spend less time searching through notes. Find customer information, outstanding balances, and inventory in the sections you need."}
              </p>
            </div>
            <dl className="ruled border-y" style={{ borderColor: "var(--rule)" }}>
              {features.map((feature) => (
                <div key={feature.title} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[13rem_minmax(0,1fr)]">
                  <dt className="font-semibold">{feature.title}</dt>
                  <dd className="leading-relaxed" style={soft}>{feature.text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="como-funciona" className="scroll-mt-20" style={{ backgroundColor: "var(--surface-alt)" }}>
          <div className={`${wrap} py-16 sm:py-24`}>
            <h2 className={h2}>{es ? "Así funciona FIA'O" : "How FIA'O works"}</h2>
            <p className="mt-4 max-w-xl leading-relaxed" style={soft}>
              {es
                ? "Organiza tu información una vez y mantén cada movimiento registrado a medida que trabajas."
                : "Set up your information once and keep each transaction recorded as you work."}
            </p>
            <Steps items={steps} />
          </div>
        </section>

        <section style={{ backgroundColor: "#B91C1C" }} aria-label={es ? "Mapa de comercios de Panamá" : "Map of Panamanian businesses"}>
          <PanamaStoresMap />
        </section>

        <section id="android" className="scroll-mt-20 text-white" style={{ backgroundColor: "#2D2926" }}>
          <div className={`${wrap} grid gap-x-16 gap-y-10 py-16 sm:py-24 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]`}>
            <div>
              <h2 className={h2}>{es ? "Lleva FIA'O contigo" : "Take FIA'O with you"}</h2>
              <p className="mt-4 max-w-xl leading-relaxed text-white/85">
                {es
                  ? "La aplicación Android incorpora herramientas para seguir trabajando desde el teléfono, incluso cuando la conexión se interrumpe."
                  : "The Android app includes tools to keep working from your phone, even when your connection drops."}
              </p>
              <ul className="mt-6 max-w-xl divide-y divide-white/20 border-y border-white/20">
                {androidPoints.map((point) => <li key={point} className="py-3.5 leading-relaxed">{point}</li>)}
              </ul>
              <p className="mt-4 text-sm text-white/75">
                {es
                  ? "La versión web funciona con conexión a internet. Las funciones sin conexión corresponden a la aplicación Android."
                  : "The web version requires an internet connection. Offline features are available in the Android application."}
              </p>
            </div>

            <div className="self-start rounded-[10px] p-6 sm:p-7" style={{ backgroundColor: "#FFFBEB", color: "#2D2926" }}>
              <h3 className="font-heading text-lg font-semibold">{es ? "Instalador APK" : "APK installer"}</h3>
              {releaseLoading ? (
                <p className="mt-2 text-sm">{es ? "Comprobando la versión disponible…" : "Checking the available version…"}</p>
              ) : hasTrustedApk ? (
                <>
                  <p className="mt-2 text-sm">{es ? "Última versión publicada:" : "Latest published version:"} <strong>{androidRelease.version_name}</strong></p>
                  <a href={androidRelease.apk_url} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 w-full">
                    <Download className="h-4 w-4" aria-hidden="true" /> {es ? "Descargar APK" : "Download APK"}
                  </a>
                </>
              ) : (
                <>
                  <p className="mt-2 text-sm leading-relaxed">
                    {releaseError
                      ? (es ? "No pudimos consultar el enlace en este momento." : "We couldn't check the download link right now.")
                      : (es ? "El enlace de descarga aparecerá aquí cuando exista una versión publicada." : "The download link will appear here when a version is published.")}
                  </p>
                  <Link to="/contact" className="btn btn-primary mt-5 w-full">{es ? "Consultar disponibilidad" : "Ask about availability"}</Link>
                </>
              )}
              <p className="mt-4 text-[0.8125rem] leading-relaxed" style={{ color: "#655D51" }}>
                {es
                  ? "Instala únicamente APK distribuidos mediante enlaces oficiales de FIA'O. Android puede solicitar confirmación antes de instalar."
                  : "Only install APK files distributed through official FIA'O links. Android may ask you to confirm the installation."}
              </p>
            </div>
          </div>
        </section>

        <section id="instalar-android" className="scroll-mt-20">
          <div className={`${wrap} py-16 sm:py-24`}>
            <h2 className={h2}>{es ? "¿Primera vez instalando FIA'O?" : "Installing FIA'O for the first time?"}</h2>
            <p className="mt-4 max-w-xl leading-relaxed" style={soft}>
              {es
                ? "No necesitas conocimientos técnicos. Sigue estos pasos desde tu teléfono Android."
                : "No technical knowledge needed. Follow these steps on your Android phone."}
            </p>
            <Steps items={installSteps} />
            <p className="mt-8 max-w-3xl text-sm leading-relaxed" style={soft}>
              {es
                ? "Descarga FIA'O únicamente desde esta página oficial. No necesitas desactivar Play Protect ni permitir instalaciones para todas las aplicaciones. Los nombres de los menús pueden variar según la marca y versión de Android."
                : "Only download FIA'O from this official page. You do not need to disable Play Protect or allow installs for every app. Menu names may vary by Android version and device brand."}
            </p>
          </div>
        </section>

        <section id="preguntas" className="scroll-mt-20" style={{ backgroundColor: "var(--surface-alt)" }}>
          <div className={`${wrap} grid gap-x-16 gap-y-8 py-16 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
            <h2 className={h2}>{es ? "Preguntas frecuentes" : "Frequently asked questions"}</h2>
            <div className="ruled border-y" style={{ borderColor: "var(--rule)" }}>
              {faqs.map((faq) => (
                <details key={faq.q} className="group">
                  <summary className="flex min-h-[3.75rem] cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                    {faq.q}
                    <ChevronDown className="h-5 w-5 flex-shrink-0 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" style={{ color: "var(--accent-text)" }} aria-hidden="true" />
                  </summary>
                  <p className="max-w-2xl pb-5 pr-8 leading-relaxed" style={soft}>{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="text-white" style={{ backgroundColor: "var(--cover)" }}>
          <div className={`${wrap} flex flex-col items-start justify-between gap-6 py-14 sm:py-16 lg:flex-row lg:items-center`}>
            <div>
              <h2 className={h2}>{es ? "Haz que cada cuenta esté en su lugar" : "Keep every account in its place"}</h2>
              <p className="mt-3 max-w-xl leading-relaxed">
                {es
                  ? "Organiza tus clientes, controla los fiados y lleva un registro más claro de tu negocio con FIA'O."
                  : "Organize customers, track credit, and keep clearer business records with FIA'O."}
              </p>
            </div>
            <Link to="/register" className="btn btn-yellow !min-h-[52px] flex-shrink-0 !px-6 !text-base">{es ? "Comenzar con FIA'O" : "Get started with FIA'O"}</Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

// Pasos en orden: aquí el número sí dice algo.
function Steps({ items }) {
  return (
    <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item, index) => (
        <li key={item.title} className="border-t pt-4" style={{ borderColor: "var(--text)" }}>
          <h3 className="font-semibold"><span className="fig mr-2" style={{ color: "var(--accent-text)" }}>{index + 1}.</span>{item.title}</h3>
          <p className="mt-2 text-[0.9375rem] leading-relaxed" style={{ color: "var(--text-muted)" }}>{item.text}</p>
        </li>
      ))}
    </ol>
  );
}
