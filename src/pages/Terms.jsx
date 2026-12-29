import React from "react";
import LegalPageLayout from "@/components/LegalPageLayout";
import { useLanguage } from "@/contexts/LanguageContext";

export default function Terms() {
  const { language } = useLanguage();
  const es = language === "es";
  const zhHans = language === "zh-Hans";
  const zhHant = language === "zh-Hant-TW";

  const sectionsDefault = es
    ? [
        {
          heading: "Sobre FIA'O",
          paragraphs: [
            "FIA'O es una herramienta digital en desarrollo para que pequeños negocios organicen clientes, fiados, pagos, productos, inventario e informes. Puede utilizarse mediante la web y una aplicación Android distribuida como APK cuando exista una versión publicada.",
            "Al acceder o utilizar el servicio, aceptas utilizarlo de acuerdo con estas condiciones y con la legislación aplicable. Si no estás de acuerdo, deja de utilizarlo."
          ]
        },
        {
          heading: "Cuenta y uso responsable",
          bullets: [
            "Proporciona información correcta y mantén actualizado el correo y los datos de tu negocio.",
            "Protege tu contraseña, tu dispositivo y los medios de acceso a tu cuenta. Eres responsable de la actividad realizada desde una sesión abierta.",
            "No intentes acceder a cuentas o información de otras personas, interferir con el servicio ni utilizar FIA'O para actividades ilegales.",
            "Introduce únicamente datos de clientes que estés autorizado a gestionar y evita guardar información sensible que no sea necesaria."
          ]
        },
        {
          heading: "Funciones y límites del servicio",
          paragraphs: [
            "FIA'O permite registrar clientes, fiados, abonos, productos y movimientos; calcular saldos; consultar alertas e informes; y exportar reportes a Excel o PDF. Algunas reglas, como límites de crédito y bloqueo automático, dependen de la configuración que establezcas.",
            "FIA'O es una herramienta de registro y organización. No es una entidad financiera, no concede préstamos, no procesa pagos ni sustituye asesoría contable, financiera o legal. La exactitud de los saldos y reportes depende de la calidad y actualización de los datos que introduces."
          ]
        },
        {
          heading: "Recordatorios y servicios externos",
          paragraphs: [
            "Los recordatorios por WhatsApp se preparan para que tú revises el texto y decidas enviarlo desde WhatsApp. FIA'O no envía automáticamente mensajes ni confirma que el destinatario los haya recibido o leído. El uso de WhatsApp queda sujeto a los términos y políticas de ese proveedor.",
            "Google, Supabase y otros proveedores externos pueden aplicar sus propias condiciones cuando utilices las funciones que dependen de sus servicios."
          ]
        },
        {
          heading: "Aplicación Android y archivo APK",
          paragraphs: [
            "La aplicación Android comparte funciones con la versión web y añade capacidades específicas, como almacenamiento local y sincronización de cambios pendientes cuando vuelve la conexión. Los cambios sin sincronizar pueden quedar pendientes o requerir revisión.",
            "Descarga e instala únicamente archivos APK disponibles mediante enlaces oficiales de FIA'O. No instales archivos modificados o recibidos de fuentes desconocidas. Android puede mostrar advertencias o solicitar autorización para instalar una aplicación desde esa fuente.",
            "Las actualizaciones pueden requerir instalar una versión más reciente. La posibilidad de conservar los datos al actualizar depende, entre otros factores, de instalar una versión oficial firmada correctamente."
          ]
        },
        {
          heading: "Tus datos y los datos de tus clientes",
          paragraphs: [
            "Conservas la responsabilidad sobre los datos que introduces en FIA'O, incluidos los registros de terceros. Debes asegurarte de contar con el permiso o fundamento necesario para recopilarlos y utilizarlos en tu negocio, y de no introducir información engañosa, ilícita o que no estés autorizado a gestionar.",
            "La Política de privacidad explica cómo se trata la información. Al utilizar FIA'O, te comprometes a respetar esa política y a no utilizar la aplicación para enviar comunicaciones no deseadas o realizar prácticas abusivas."
          ]
        },
        {
          heading: "Disponibilidad, cambios y suspensión",
          paragraphs: [
            "FIA'O está en desarrollo y puede contener errores, interrupciones o funciones que cambien. Podemos modificar, retirar o suspender funciones para mantener, mejorar o proteger el servicio. Procuraremos informar los cambios relevantes cuando sea razonablemente posible.",
            "Podemos limitar o suspender el acceso cuando exista un uso abusivo, un riesgo de seguridad, una obligación legal o una conducta que ponga en peligro el servicio o a otras personas."
          ]
        },
        {
          heading: "Propiedad intelectual",
          paragraphs: [
            "La marca FIA'O, sus logotipos, diseño, textos y componentes de software pertenecen a sus respectivos titulares. Estas condiciones te permiten utilizar el servicio para tu actividad, pero no transfieren la propiedad del software ni autorizan a copiar, revender o distribuir versiones modificadas sin permiso."
          ]
        },
        {
          heading: "Responsabilidad y recomendaciones",
          paragraphs: [
            "Utiliza los informes de FIA'O como apoyo para llevar tus registros, no como sustituto de tus libros contables, comprobantes o asesoría profesional. Verifica los datos importantes y conserva los comprobantes que necesites para tu negocio.",
            "En la medida permitida por la ley, FIA'O no garantiza que el servicio esté disponible sin interrupciones ni que sea adecuado para todos los procesos de cada negocio. Nada de estas condiciones elimina derechos que la legislación aplicable no permita excluir."
          ]
        },
        {
          heading: "Cambios a estas condiciones y ley aplicable",
          paragraphs: [
            "Estas condiciones pueden actualizarse cuando cambie el servicio o sus requisitos. La fecha de revisión se mostrará en esta página. El uso continuado después de una actualización indica que conoces la nueva versión, sin perjuicio de los requisitos legales que correspondan.",
            "Estas condiciones se interpretan conforme a las leyes de la República de Panamá, sin perjuicio de las normas imperativas que puedan resultar aplicables."
          ]
        }
      ]
    : [
        {
          heading: "About FIA'O",
          paragraphs: [
            "FIA'O is a digital tool in development that helps small businesses organize customers, credit, payments, products, inventory, and reports. It can be used through the website and an Android app distributed as an APK when a release is published.",
            "By accessing or using the service, you agree to use it in accordance with these terms and applicable law. If you do not agree, stop using it."
          ]
        },
        {
          heading: "Your account and responsible use",
          bullets: [
            "Provide accurate information and keep your email and business details up to date.",
            "Protect your password, device, and account access methods. You are responsible for activity performed through an active session.",
            "Do not attempt to access other people's accounts or information, interfere with the service, or use FIA'O for illegal activities.",
            "Only enter customer data you are authorized to manage, and avoid storing sensitive information that is not needed."
          ]
        },
        {
          heading: "Features and service limitations",
          paragraphs: [
            "FIA'O lets you record customers, credit, payments, products, and transactions; calculate balances; review alerts and reports; and export reports to Excel or PDF. Some rules, such as credit limits and automatic blocking, depend on your settings.",
            "FIA'O is a record-keeping and organization tool. It is not a financial institution, does not provide loans, does not process payments, and does not replace accounting, financial, or legal advice. The accuracy of balances and reports depends on the quality and freshness of the information you enter."
          ]
        },
        {
          heading: "Reminders and third-party services",
          paragraphs: [
            "WhatsApp reminders are prepared so you can review the text and decide whether to send it through WhatsApp. FIA'O does not automatically send messages or confirm that a recipient received or read them. WhatsApp use is subject to that provider's terms and policies.",
            "Google, Supabase, and other third-party providers may apply their own terms when you use features that rely on their services."
          ]
        },
        {
          heading: "Android app and APK file",
          paragraphs: [
            "The Android app shares features with the web version and adds app-specific capabilities, such as local storage and syncing pending changes when connectivity returns. Unsynced changes may remain pending or need review.",
            "Only download and install APK files made available through official FIA'O links. Do not install modified files or files received from unknown sources. Android may display warnings or ask you to authorize installation from that source.",
            "Updates may require installing a newer version. Keeping data when updating depends, among other things, on installing an official version signed correctly."
          ]
        },
        {
          heading: "Your data and your customers' data",
          paragraphs: [
            "You remain responsible for the information you enter into FIA'O, including records about other people. Make sure you have the necessary permission or legal basis to collect and use it for your business, and do not enter misleading, unlawful, or unauthorized information.",
            "The Privacy Policy explains how information is handled. By using FIA'O, you agree to respect that policy and not use the app to send unwanted communications or engage in abusive practices."
          ]
        },
        {
          heading: "Availability, changes, and suspension",
          paragraphs: [
            "FIA'O is in development and may contain errors, interruptions, or features that change. We may modify, remove, or suspend features to maintain, improve, or protect the service. We will try to communicate significant changes when reasonably possible.",
            "We may restrict or suspend access when there is abusive use, a security risk, a legal requirement, or conduct that endangers the service or other people."
          ]
        },
        {
          heading: "Intellectual property",
          paragraphs: [
            "The FIA'O brand, logos, design, text, and software components belong to their respective owners. These terms allow you to use the service for your business, but do not transfer ownership of the software or authorize you to copy, resell, or distribute modified versions without permission."
          ]
        },
        {
          heading: "Liability and recommendations",
          paragraphs: [
            "Use FIA'O reports as support for your records, not as a replacement for accounting books, receipts, or professional advice. Verify important information and keep the documents your business needs.",
            "To the extent allowed by law, FIA'O does not guarantee uninterrupted availability or suitability for every business process. Nothing in these terms removes rights that applicable law does not allow to be excluded."
          ]
        },
        {
          heading: "Changes to these terms and applicable law",
          paragraphs: [
            "These terms may be updated when the service or its requirements change. The revision date will appear on this page. Continued use after an update means you are aware of the new version, subject to any legal requirements that apply.",
            "These terms are interpreted under the laws of the Republic of Panama, without prejudice to mandatory rules that may apply."
          ]
        }
      ];

  const sections = zhHans ? [{"heading":"关于 FIA'O","paragraphs":["FIA'O 是一款仍在开发中的数字工具，帮助小型商家整理客户、赊账、收款、商品、库存和报表。你可以通过网站使用；正式发布后，也可以使用以 APK 文件形式提供的 Android 应用程序。","访问或使用本服务，即表示你同意按照本条款及适用法律使用本服务。如果你不同意，请停止使用。"]},{"heading":"账户与负责任的使用","bullets":["提供准确的信息，并及时更新电子邮箱和店铺资料。","妥善保护密码、设备和账户访问方式。通过已登录会话进行的操作由你负责。","不得尝试访问他人的账户或信息、干扰服务运行，或将 FIA'O 用于违法活动。","只输入你获准管理的客户资料，并避免保存不必要的敏感信息。"]},{"heading":"功能与服务限制","paragraphs":["FIA'O 可用于登记客户、赊账、收款、商品和交易；计算欠款余额；查看提醒和报表；并将报表导出为 Excel 或 PDF。部分规则（例如赊账额度和超额赊账拦截）取决于你的设置。","FIA'O 是用于记录和整理业务信息的工具。它不是金融机构，不提供贷款，不处理付款，也不能替代会计、财务或法律建议。余额和报表的准确性，取决于你输入的信息是否完整、准确并及时更新。"]},{"heading":"提醒与第三方服务","paragraphs":["WhatsApp 提醒由 FIA'O 预先准备，供你检查内容并自行决定是否通过 WhatsApp 发送。FIA'O 不会自动发送消息，也无法确认收件人是否收到或读过消息。使用 WhatsApp 时，仍须遵守该服务提供方的条款和政策。","使用依赖 Google、Supabase 或其他第三方服务的功能时，也可能受到这些服务提供方各自条款的约束。"]},{"heading":"Android 应用与 APK 文件","paragraphs":["Android 应用包含网页版的部分功能，并增加特定的应用能力，例如本地存储，以及网络恢复后同步尚未提交的更改。尚未同步的更改可能继续处于待处理状态，或需要你检查。","只从 FIA'O 官方链接下载和安装 APK 文件。不要安装经过修改的文件，也不要安装来自未知来源的文件。Android 可能显示警告，或要求你授权从该来源安装应用程序。","应用更新可能需要安装较新的版本。更新时能否保留数据，取决于多项因素，其中包括是否安装了正确签名的官方版本。"]},{"heading":"你的资料与客户资料","paragraphs":["你仍须对输入 FIA'O 的信息负责，包括涉及其他人的记录。请确认你拥有为业务收集和使用这些信息所需的许可或法律依据，也不要输入误导性、违法或未经授权管理的信息。","《隐私政策》说明 FIA'O 如何处理信息。使用 FIA'O 即表示你同意遵守该政策，不得利用应用程序发送未经请求的通信或从事滥用行为。"]},{"heading":"服务可用性、变更与暂停","paragraphs":["FIA'O 仍在开发中，可能出现错误、服务中断或功能变更。为了维护、改进或保护服务，我们可能修改、移除或暂停部分功能。在合理可行的情况下，我们会尽量告知重要变更。","如发生滥用行为、安全风险、法律要求，或某种行为可能危及服务或他人，我们可能限制或暂停相关访问权限。"]},{"heading":"知识产权","paragraphs":["FIA'O 品牌、标志、设计、文字和软件组件均属于各自权利人。本条款允许你为经营业务而使用本服务，但不会将软件所有权转让给你，也不允许你未经许可复制、转售或分发修改后的版本。"]},{"heading":"责任与使用建议","paragraphs":["请将 FIA'O 报表作为整理记录的辅助工具，而不要将其视为会计账簿、收据或专业建议的替代品。请核实重要信息，并保留业务所需的文件。","在法律允许的范围内，FIA'O 不保证服务始终不中断，也不保证适用于每家商户的所有业务流程。本条款不排除适用法律规定不得排除的任何权利。"]},{"heading":"本条款的变更与适用法律","paragraphs":["当服务或其要求发生变化时，本条款可能随之更新。修订日期会显示在本页面。更新后继续使用本服务，即表示你已知悉新版本，但仍须遵守适用的法律要求。","本条款依据巴拿马共和国法律解释，但不影响可能适用的强制性规定。"]}] : zhHant ? [{"heading":"關於 FIA'O","paragraphs":["FIA'O 是一款仍在開發中的數位工具，協助小型商家整理客戶、賒帳、收款、商品、庫存和報表。你可以透過網站使用；正式發布後，也可以使用以 APK 檔案形式提供的 Android 應用程式。","存取或使用本服務，即表示你同意依照本條款及適用法律使用本服務。如果你不同意，請停止使用。"]},{"heading":"帳戶與負責任的使用","bullets":["提供正確資訊，並及時更新電子郵件和店鋪資料。","妥善保護密碼、裝置和帳戶存取方式。透過已登入工作階段進行的操作由你負責。","不得嘗試存取他人的帳戶或資訊、干擾服務運作，或將 FIA'O 用於違法活動。","只輸入你獲準管理的客戶資料，並避免儲存不必要的敏感資訊。"]},{"heading":"功能與服務限制","paragraphs":["FIA'O 可用來登記客戶、賒帳、收款、商品和交易；計算欠款餘額；查看提醒和報表；並將報表匯出為 Excel 或 PDF。部分規則（例如賒帳額度和超額賒帳攔截）取決於你的設定。","FIA'O 是用來記錄和整理業務資訊的工具。它不是金融機構，不提供貸款、不處理付款，也不能取代會計、財務或法律建議。餘額與報表的正確性，取決於你輸入的資訊是否完整、正確並及時更新。"]},{"heading":"提醒與第三方服務","paragraphs":["WhatsApp 提醒由 FIA'O 預先準備，供你檢查內容並自行決定是否透過 WhatsApp 傳送。FIA'O 不會自動傳送訊息，也無法確認收件人是否收到或讀過訊息。使用 WhatsApp 時，仍須遵守該服務提供者的條款和政策。","使用依賴 Google、Supabase 或其他第三方服務的功能時，也可能受到這些服務提供者各自條款的約束。"]},{"heading":"Android 應用程式與 APK 檔案","paragraphs":["Android 應用程式包含網頁版的部分功能，並增加專屬功能，例如本機儲存，以及網路恢復後同步尚未送出的變更。尚未同步的變更可能持續處於待處理狀態，或需要你檢查。","只從 FIA'O 官方連結下載和安裝 APK 檔案。不要安裝經過修改的檔案，也不要安裝來自未知來源的檔案。Android 可能顯示警告，或要求你授權從該來源安裝應用程式。","應用程式更新可能需要安裝較新的版本。更新時能否保留資料，取決於多項因素，其中包括是否安裝了正確簽署的官方版本。"]},{"heading":"你的資料與客戶資料","paragraphs":["你仍須對輸入 FIA'O 的資訊負責，包括涉及其他人的紀錄。請確認你擁有為業務蒐集和使用這些資訊所需的許可或法律依據，也不要輸入誤導性、違法或未經授權管理的資訊。","《隱私權政策》說明 FIA'O 如何處理資訊。使用 FIA'O 即表示你同意遵守該政策，不得利用應用程式傳送未經請求的訊息或從事濫用行為。"]},{"heading":"服務可用性、變更與暫停","paragraphs":["FIA'O 仍在開發中，可能出現錯誤、服務中斷或功能變更。為了維護、改善或保護服務，我們可能修改、移除或暫停部分功能。在合理可行的情況下，我們會盡量告知重要變更。","如發生濫用行為、安全風險、法律要求，或某種行為可能危及服務或他人，我們可能限制或暫停相關存取權限。"]},{"heading":"智慧財產權","paragraphs":["FIA'O 品牌、標誌、設計、文字和軟體元件均屬於各自權利人。本條款允許你為經營業務而使用本服務，但不會將軟體所有權移轉給你，也不允許你未經許可複製、轉售或散布修改後的版本。"]},{"heading":"責任與使用建議","paragraphs":["請將 FIA'O 報表作為整理紀錄的輔助工具，而不要將其視為會計帳簿、收據或專業建議的替代品。請核對重要資訊，並保留業務所需的文件。","在法律允許的範圍內，FIA'O 不保證服務始終不中斷，也不保證適用於每家商家的所有業務流程。本條款不排除適用法律規定不得排除的任何權利。"]},{"heading":"本條款的變更與適用法律","paragraphs":["當服務或其要求發生變化時，本條款可能隨之更新。修訂日期會顯示在本頁面。更新後繼續使用本服務，即表示你已知悉新版本，但仍須遵守適用的法律要求。","本條款依照巴拿馬共和國法律解釋，但不影響可能適用的強制性規定。"]}] : sectionsDefault;

  return (
    <LegalPageLayout
      title={es ? "Términos y condiciones" : zhHans ? "条款与条件" : zhHant ? "條款與條件" : "Terms and conditions"}
      updated={es ? "Última actualización: 14 de noviembre de 2026" : zhHans || zhHant ? "更新日期：2026年11月14日" : "Last updated: November 14, 2026"}
      intro={es
        ? "Estas condiciones describen las reglas básicas para utilizar FIA'O desde la web y la aplicación Android."
        : zhHans ? "本条款说明通过网站和 Android 应用使用 FIA'O 时应遵守的基本规则。" : zhHant ? "本條款說明透過網站和 Android 應用程式使用 FIA'O 時應遵守的基本規則。" : "These terms describe the basic rules for using FIA'O through the website and Android app."}
      notice={es
        ? "FIA'O sigue en desarrollo. Este texto es un borrador informativo para el prototipo y debe revisarse con asesoría jurídica antes de ofrecer el servicio comercialmente."
        : zhHans ? "FIA'O 仍在开发中。本内容是原型阶段的说明性草案，在正式对外提供服务前，应由法律顾问审阅。" : zhHant ? "FIA'O 仍在開發中。本內容是原型階段的說明性草案，在正式對外提供服務前，應由法律顧問審閱。" : "FIA'O is still in development. This is an informational draft for the prototype and should be reviewed by legal counsel before the service is offered commercially."}
      sections={sections}
    />
  );
}
