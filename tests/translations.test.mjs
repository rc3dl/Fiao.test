import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { translations } from "../src/lib/translations.js";
import { collectTexts } from "./support/uiTexts.mjs";

const { es } = translations;
const translated = (text) => typeof text.split(".").reduce((o, part) => o?.[part], es) === "string" || es.copy[text] !== undefined || es.copy[text.trim()] !== undefined;
const { texts, dynamic, sentences } = await collectTexts();

// Textos que son iguales en los dos idiomas o que no son para la persona.
const SAME = new Set(["", "ESP", "ENG", "×"]);

test("todo texto que pasa por t(...) tiene español", () => {
  assert.ok(texts.size > 200, "el analizador no encontró los textos");
  assert.deepEqual([...texts].filter(([text]) => !SAME.has(text) && !translated(text)).map(([text, file]) => `${file}: ${text}`), []);
});

test("los valores van como {marcadores}, no pegados a la frase", () => {
  assert.deepEqual(dynamic, []); // t(`Hola ${nombre}`) obliga a adivinar la traducción a partir del texto final
});

test("los mensajes de reglas y errores (src/lib, src/api, src/offline) tienen español", () => {
  const files = /^(lib\/(apiError|authLink|contact|credit|password|products|settings)|api\/(authClient|clientsApi|contactApi|creditApi|session|setupApi)|offline\/)/;
  assert.deepEqual([...sentences].filter(([text, file]) => files.test(file) && !translated(text)).map(([text, file]) => `${file}: ${text}`), []);
});

test("cada regla que responde la base de datos tiene español", async () => {
  const sql = await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8");
  const shape = (text) => text.replace(/\{\w+\}|%/g, "?");
  const known = new Set(Object.keys(es.copy).map(shape));
  const messages = [...sql.matchAll(/raise exception '([^']+)'|v_msg := '([^']+)'/g)].map((m) => m[1] || m[2]);
  assert.ok(messages.length > 15);
  assert.deepEqual([...new Set(messages)].filter((m) => !known.has(shape(m))), []);
});

test("las plantillas con {valores} conservan los mismos marcadores en español", () => {
  const marks = (text) => [...new Set([...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join();
  for (const [en, spanish] of Object.entries(es.copy)) assert.equal(marks(spanish), marks(en), en);
});

test("secciones jerárquicas: mismas claves en español e inglés", () => {
  for (const group of ["nav", "common", "auth", "pages"]) {
    assert.deepEqual(Object.keys(es[group]).sort(), Object.keys(translations.en[group]).sort(), group);
  }
});

const placeholders = (text) => [...new Set([...String(text).matchAll(/\{(\w+)\}/g)].map((match) => match[1]))].sort();

test("los locales chinos cubren todas las claves del diccionario español y preservan marcadores", () => {
  const sourceKeys = Object.keys(es.copy);
  assert.ok(sourceKeys.length >= 619, "se mantiene el inventario base de 619 claves");
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    assert.ok(translations[language], language);
    for (const key of sourceKeys) {
      assert.equal(typeof translations[language].copy[key], "string", `${language}: ${key}`);
      assert.deepEqual(placeholders(translations[language].copy[key]), placeholders(key), `${language}: ${key}`);
    }
  }
});

test("los cuatro idiomas conservan la estructura jerárquica", () => {
  for (const language of ["en", "zh-Hans", "zh-Hant-TW"]) {
    for (const group of ["nav", "common", "auth", "pages"]) assert.deepEqual(Object.keys(translations[language][group]).sort(), Object.keys(es[group]).sort(), `${language}.${group}`);
  }
});

test("los textos auxiliares del diseño legal están traducidos en los cuatro idiomas", () => {
  const keys = ["Back to home", "About the project's status", "For support questions, sign in to your account and use the Contact section.", "Sign in."];
  for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) assert.equal(typeof translations[language].copy[key], "string", language + ": " + key);
  }
});

const hasLocaleText = (locale, text) => {
  const nested = text.split(".").reduce((value, part) => value?.[part], locale);
  return typeof nested === "string" || locale.copy?.[text] !== undefined || locale.copy?.[text.trim()] !== undefined;
};

test("todas las claves literales t() tienen traducción en chino simplificado y tradicional", () => {
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    const missing = [...texts]
      .filter(([text]) => !SAME.has(text) && !hasLocaleText(translations[language], text))
      .map(([text, file]) => file + ": " + text);
    assert.deepEqual(missing, [], language);
  }
});

test("los mensajes dinámicos de inventario, dirección y Google existen en los cuatro diccionarios", () => {
  const keys = [
    "Not enough stock of {name}: only {stock} available.",
    "{name} is sold in whole units: enter a whole number.",
    "Street or avenue is too long (maximum {count} characters).",
    "Corregimiento is too long (maximum {count} characters).",
    "District is too long (maximum {count} characters).",
    "Province is too long (maximum {count} characters).",
    "Additional address reference is too long (maximum {count} characters).",
    "Google did not return an ID token. Please try again."
  ];
  for (const language of ["es", "en", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      assert.equal(typeof translations[language].copy[key], "string", language + ": " + key);
      assert.deepEqual(placeholders(translations[language].copy[key]), placeholders(key), language + ": " + key);
    }
  }
});


test("Perfil: todas las etiquetas, ayudas y errores de exportación están en copy para los cuatro idiomas", () => {
  const keys = [
    "Your store",
    "Business information",
    "Account",
    "Full name",
    "Store name",
    "Appears in the reminders you send to your customers.",
    "Phone",
    "RUC / ID",
    "Store location (optional)",
    "Fill in whichever details you have to identify your store's location.",
    "Street or avenue",
    "Corregimiento",
    "District",
    "Province",
    "Store, plaza or additional reference",
    "Saving...",
    "Save changes",
    "You have unsaved changes.",
    "Credit rules",
    "These rules apply to all your customers when you register credit.",
    "Loading your rules...",
    "Could not load your rules:",
    "Default credit limit (B/.)",
    "Enter a number.",
    "Customers without their own limit can owe up to {amount}.",
    "Days to pay",
    "Used when you register a credit without choosing a due date.",
    "Automatic blocking",
    "Stop new credit when it would take a customer over their limit.",
    "Save rules",
    "Business information saved.",
    "Credit rules saved.",
    "Email",
    "Notifications",
    "Bell alerts for overdue accounts and low stock.",
    "Could not save:",
    "Guided tour",
    "The essentials in about two minutes.",
    "Start tour",
    "Log out",
    "Save my notebook",
    "An Excel file with your customers, what each one owes, every credit and payment, and your products.",
    "It contains names and debts: keep it where only you can see it. It's for reading and keeping, not for loading the account again. If another phone has unsent changes, sync it first: they won't be in the file.",
    "Include phone numbers",
    "Whoever gets the file will see your customers' numbers.",
    "The numbers saved for each customer stay out. Any number you typed in a name or a description still shows.",
    "Preparing...",
    "Save or share my notebook",
    "Download my notebook",
    "Choose where to keep it. The debts in the file add up to {amount}.",
    "Notebook downloaded. The debts in the file add up to {amount}.",
    "Could not create the file. Try again.",
    "Try again",
    "Full name is too long (maximum {count} characters).",
    "Store name is too long (maximum {count} characters).",
    "Phone is too long (maximum {count} characters).",
    "RUC / ID is too long (maximum {count} characters).",
    "Street or avenue is too long (maximum {count} characters).",
    "Corregimiento is too long (maximum {count} characters).",
    "District is too long (maximum {count} characters).",
    "Province is too long (maximum {count} characters).",
    "Additional address reference is too long (maximum {count} characters).",
    "Use only numbers, spaces, + ( ) or -.",
    "Phone must have between 7 and 15 digits.",
    "The credit limit must be a number (for example 100).",
    "That credit limit is too high (maximum B/. 100,000).",
    "Days to pay must be a whole number from 1 to 365."
  ];
  // Inglés usa las propias claves como texto fuente y no necesita duplicarlas en copy.
  for (const language of ["es", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      const value = translations[language].copy[key];
      assert.equal(typeof value, "string", language + ": " + key);
      assert.deepEqual(placeholders(value), placeholders(key), language + ": " + key);
    }
  }
  assert.equal(translations["zh-Hans"].copy.Account, "账户");
  assert.equal(translations["zh-Hant-TW"].copy.Account, "帳戶");
  assert.equal(translations["zh-Hans"].copy.Notifications, "通知");
  assert.equal(translations["zh-Hant-TW"].copy.Notifications, "通知");
  assert.match(translations["zh-Hans"].copy.Corregimiento, /巴拿马行政区/);
  assert.match(translations["zh-Hant-TW"].copy.Corregimiento, /巴拿馬行政區/);
  assert.doesNotMatch(translations["zh-Hant-TW"].copy.Corregimiento, /División administrativa|No sustituirla|barrio genérico/);
});


test("las etiquetas breves del diccionario chino conservan su significado y contexto", () => {
  const expected = {
  "zh-Hans": {
    "They owe you today": "当前待收欠款",
    "Remind by WhatsApp": "通过 WhatsApp 提醒",
    "credit": "赊账",
    "or": "或",
    "of": "的",
    "and": "和",
    "page": "页面",
    "alert": "提醒",
    "status": "状态",
    "overdue": "已逾期",
    "Security": "安全",
    "Update": "更新",
    "Description": "说明",
    "Owes": "欠款",
    "Credit sale": "赊账销售",
    "account": "账户",
    "Sale": "销售",
    "Collected": "已收款",
    "Collected in period": "本期间已收款",
    "No debt": "无欠款",
    "On Time": "无欠款",
    "Not due yet": "未逾期",
    " · Out of stock": "· 已售罄",
    " · Running low": "· 库存偏低",
    "All": "全部",
    "Current": "当前",
    "Verify": "核实",
    "Today": "今天",
    "Confirm": "确认",
    "The customer": "客户",
    "Sync": "同步",
    "Rice": "大米",
    "No": "否",
    "Your name": "你的姓名",
    "Phone": "电话号码",
    "product is": "件商品",
    "products are": "件商品",
    "accounts": "账户",
    "purchase": "购买",
    "unit": "件",
    "units": "件",
    "lb": "磅",
    "kg": "公斤",
    "bottle": "瓶",
    "left": "剩余",
    "day": "天",
    "days": "天",
    "From": "开始",
    "To": "至",
    "New": "新增",
    "Version": "版本",
    "Status": "状态",
    "Total": "合计",
    "Name": "姓名",
    "Welcome back": "欢迎回来",
    "Verification code": "验证码",
    "and {count} more": "还有 {count} 个",
    "running low:": "库存偏低：",
    "running low or out of stock:": "库存偏低或已售罄："
  },
  "zh-Hant-TW": {
    "They owe you today": "目前待收欠款",
    "Remind by WhatsApp": "透過 WhatsApp 提醒",
    "credit": "賒帳",
    "or": "或",
    "of": "的",
    "and": "和",
    "page": "頁面",
    "alert": "提醒",
    "status": "狀態",
    "overdue": "已逾期",
    "Security": "安全",
    "Update": "更新",
    "Description": "說明",
    "Owes": "欠款",
    "Credit sale": "賒帳銷售",
    "account": "帳戶",
    "Sale": "銷售",
    "Collected": "已收款",
    "Collected in period": "本期間已收款",
    "No debt": "無欠款",
    "On Time": "無欠款",
    "Not due yet": "未逾期",
    " · Out of stock": "· 已售罄",
    " · Running low": "· 庫存偏低",
    "All": "全部",
    "Current": "目前",
    "Verify": "核實",
    "Today": "今天",
    "Confirm": "確認",
    "The customer": "客戶",
    "Sync": "同步",
    "Rice": "白米",
    "No": "否",
    "Your name": "你的姓名",
    "Phone": "電話號碼",
    "product is": "件商品",
    "products are": "件商品",
    "accounts": "帳戶",
    "purchase": "購買",
    "unit": "件",
    "units": "件",
    "lb": "磅",
    "kg": "公斤",
    "bottle": "瓶",
    "left": "剩餘",
    "day": "天",
    "days": "天",
    "From": "開始",
    "To": "至",
    "New": "新增",
    "Version": "版本",
    "Status": "狀態",
    "Total": "合計",
    "Name": "姓名",
    "Welcome back": "歡迎回來",
    "Verification code": "驗證碼",
    "and {count} more": "還有 {count} 個",
    "running low:": "庫存偏低：",
    "running low or out of stock:": "庫存偏低或已售罄："
  }
};
  for (const [language, entries] of Object.entries(expected)) {
    for (const [key, value] of Object.entries(entries)) {
      assert.equal(translations[language].copy[key], value, language + ": " + key);
      assert.deepEqual(placeholders(value), placeholders(key), language + ": " + key);
    }
  }
  assert.doesNotMatch(translations["zh-Hant-TW"].copy.credit, /Compra que el cliente/);
  assert.doesNotMatch(translations["zh-Hant-TW"].copy.status, /Importe que el cliente/);
  assert.doesNotMatch(translations["zh-Hant-TW"].copy.overdue, /mantener「待收款」/);
});


test("las frases compuestas de informes y crédito se traducen como unidades completas", () => {
  const keys = [
    "Room left: {room} of {limit}",
    "New customers: {count} of {total}",
    "Showing {from}–{to} of {total}",
    "Start date",
    "End date",
    "If an account exists with that email, you'll receive a password reset link shortly."
  ];
  for (const language of ["es", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      const value = translations[language].copy[key];
      assert.equal(typeof value, "string", language + ": " + key);
      assert.deepEqual(placeholders(value), placeholders(key), language + ": " + key);
    }
  }
});

test("los componentes no concatenan la preposición aislada of en frases chinas", async () => {
  const paths = [
    "../src/components/credit/CustomerCard.jsx",
    "../src/pages/Reports.jsx"
  ];
  for (const path of paths) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /t\(["']of["']\)/, path);
  }
});


test("las etiquetas de conflictos de sincronización están traducidas en español y ambos chinos", () => {
  const keys = [
    "Product", "Product name", "Credit limit", "Due date", "Note", "Price", "Stock",
    "Unit", "Minimum stock", "Product image", "Items", "Default credit limit", "Address"
  ];
  for (const language of ["es", "zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      assert.equal(typeof translations[language].copy[key], "string", language + ": " + key);
      assert.notEqual(translations[language].copy[key], key, language + ": untranslated " + key);
    }
  }
});


test("los valores booleanos del panel de sincronización están localizados en los tres idiomas", () => {
  assert.equal(translations.es.copy.Enabled, "Activado");
  assert.equal(translations.es.copy.Disabled, "Desactivado");
  assert.equal(translations["zh-Hans"].copy.Enabled, "已启用");
  assert.equal(translations["zh-Hans"].copy.Disabled, "已停用");
  assert.equal(translations["zh-Hant-TW"].copy.Enabled, "已啟用");
  assert.equal(translations["zh-Hant-TW"].copy.Disabled, "已停用");
});

test("la etiqueta genérica Change no se confunde con cambiar el idioma", () => {
  assert.equal(translations["zh-Hans"].copy.Change, "更改");
  assert.equal(translations["zh-Hant-TW"].copy.Change, "更改");
});

test("los diccionarios chinos conservan las etiquetas válidas de antigüedad sin notas editoriales", () => {
  assert.equal(translations["zh-Hans"].copy["Pending for {days}"], "尚有欠款已持续 {days} 天");
  assert.equal(translations["zh-Hans"].copy["Pending for {days} day"], "尚有欠款已持续 {days} 天");
  assert.equal(translations["zh-Hans"].copy["Pending for 1 day"], "尚有欠款已持续 1 天");
  assert.equal(translations["zh-Hans"].copy["Pending for {days} days"], "尚有欠款已持续 {days} 天");
  assert.equal(translations["zh-Hant-TW"].copy["Pending for {days}"], "尚有欠款已持續 {days} 天");
  assert.equal(translations["zh-Hant-TW"].copy["Pending for {days} day"], "尚有欠款已持續 {days} 天");
  assert.equal(translations["zh-Hant-TW"].copy["Pending for 1 day"], "尚有欠款已持續 1 天");
  assert.equal(translations["zh-Hant-TW"].copy["Pending for {days} days"], "尚有欠款已持續 {days} 天");
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    assert.doesNotMatch(Object.values(translations[language].copy).join("\\n"), /~~|旧稿，弃用/);
  }
});

test("los diccionarios no mezclan caracteres exclusivos del otro sistema de escritura", () => {
  const traditionalOnly = "後發業會應對還這該過進書見開關長變現話個們裡體頭實點條時務帳財貨筆錄認讓為與從來無網電門問寫車東買賣邊遠處聲聽觀萬專眾國經數線標備試雲傳設記論動區號圖頁給請現務邊沒學盡廣際簡轉張兒準養復園穩歡響隨團";
  const simplifiedOnly = "后发业会应对还这该过进书见开关长变现话个们里体头实点条时务账财货笔录认让为与从来无网电门问写车东买卖边远处声听观万专众国经数线标备试云传设记论动区号图页给请现务边没学尽广际简转张儿准养复园稳欢响随团";
  const hans = JSON.stringify(translations["zh-Hans"]);
  const hant = JSON.stringify(translations["zh-Hant-TW"]);
  assert.equal([...traditionalOnly].find((char) => hans.includes(char)), undefined);
  assert.equal([...simplifiedOnly].find((char) => hant.includes(char)), undefined);
});

test("las etiquetas chinas de cobro y archivo describen correctamente la acción", () => {
  assert.equal(translations["zh-Hans"].copy["Pending since today"], "今日登记，待收款");
  assert.equal(translations["zh-Hant-TW"].copy["Pending since today"], "今日登記，待收款");
  assert.equal(translations["zh-Hans"].copy["Archive this client"], "归档此客户");
  assert.equal(translations["zh-Hans"].copy["Archiving..."], "正在归档…");
  assert.equal(translations["zh-Hant-TW"].copy["Archive this client"], "封存此客戶");
  assert.equal(translations["zh-Hant-TW"].copy["Archiving..."], "正在封存…");
  assert.match(translations["zh-Hans"].copy["When you give credit, write it down and FIA'O will tell you when to collect it."], /让客户赊账/);
  assert.match(translations["zh-Hant-TW"].copy["When you give credit, write it down and FIA'O will tell you when to collect it."], /讓客戶賒帳/);
});

test("el error del campo Province contempla también las comarcas panameñas", () => {
  assert.match(translations["zh-Hans"].copy["Province is too long (maximum {count} characters)."], /省份或原住民族自治区/);
  assert.match(translations["zh-Hant-TW"].copy["Province is too long (maximum {count} characters)."], /省份或原住民族自治區/);
});

test("el campo de ubicación Province incluye las comarcas en ambos locales chinos", () => {
  assert.equal(translations["zh-Hans"].copy.Province, "省份或原住民族自治区（Comarca）");
  assert.equal(translations["zh-Hant-TW"].copy.Province, "省份或原住民族自治區（Comarca）");
});

test("los errores de dirección en chino identifican los campos administrativos de Panamá", () => {
  assert.match(translations["zh-Hans"].copy["Corregimiento is too long (maximum {count} characters)."], /巴拿马行政区（Corregimiento）/);
  assert.match(translations["zh-Hans"].copy["District is too long (maximum {count} characters)."], /区（Distrito）/);
  assert.match(translations["zh-Hant-TW"].copy["Corregimiento is too long (maximum {count} characters)."], /巴拿馬行政區（Corregimiento）/);
  assert.match(translations["zh-Hant-TW"].copy["District is too long (maximum {count} characters)."], /區（Distrito）/);
});

test("los formularios tradicionales usan 留空 para un campo sin valor", () => {
  assert.match(translations["zh-Hant-TW"].copy["Credit limit (B/.) — empty = use your default"], /留空/);
  assert.doesNotMatch(translations["zh-Hant-TW"].copy["Credit limit (B/.) — empty = use your default"], /留白/);
});
test("los estilos tipográficos de cifras y hojas respetan el fallback regional chino", async () => {
  const css = await readFile(new URL("../src/index.css", import.meta.url), "utf8");
  assert.match(css, /html\[lang="zh-Hans"\][\s\S]*?Noto Sans CJK SC/);
  assert.match(css, /html\[lang="zh-Hant-TW"\][\s\S]*?Noto Sans CJK TC/);
  assert.match(css, /\.fiao-num:not\([^)]*\)\s*\{\s*font-family:\s*"FIAO Cifras",\s*var\(--font-body\)/);
  assert.match(css, /\.fiao-sheet-title\s*\{\s*font-family:\s*var\(--font-heading\)/);
  const componentPaths = ["../src/native/MobileDashboard.jsx", "../src/pages/Setup.jsx", "../src/tour/TourOverlay.jsx"];
  for (const path of componentPaths) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.doesNotMatch(source, /fontFamily:\s*"Poppins/);
    assert.match(source, /fontFamily:\s*"var\(--font-(?:heading|display)\)"/);
  }
});


test("las claves que llegan a t() desde arreglos y funciones están en ambos locales chinos", () => {
  // Estas etiquetas no aparecen como literales en t(...): llegan desde constantes, opciones o funciones.
  const keys = [
    "Features", "How it works", "Android app", "FAQ",
    "Partial Payment", "Full Payment", "Inventory", "Register credit sale",
    "Add credit sale", "Register Payment",
    "Pantry", "Bakery", "Beverages", "Dairy", "Snacks", "Cleaning", "Other",
    "unit", "units", "lb", "kg", "bottle", "bottles", "pack", "packs",
    "box", "boxes", "bag", "bags", "liter", "liters",
    "Paid", "Pending", "Overdue",
    "Behind on payment", "Due today", "Next 7 days", "Further ahead",
    "Collect today", "Who to collect", "Today", "Yesterday",
    "Status: {status}",
  ];
  for (const language of ["zh-Hans", "zh-Hant-TW"]) {
    for (const key of keys) {
      const value = translations[language].copy[key];
      assert.equal(typeof value, "string", language + ": " + key);
      assert.deepEqual(placeholders(value), placeholders(key), language + ": " + key);
    }
  }
});
