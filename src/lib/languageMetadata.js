export const LANGUAGE_METADATA = {
  es: {
    label: "Español",
    locale: "es-PA",
    title: "FIA'O | Controla tus fiados y tu negocio",
    description: "Organiza clientes, fiados, pagos e inventario desde un solo lugar. Controla los saldos, registra movimientos y consulta informes con FIA'O.",
    ogTitle: "FIA'O | Controla tus fiados y tu negocio",
    ogDescription: "Registra fiados y abonos, organiza clientes y productos, controla existencias y consulta informes con FIA'O.",
    ogLocale: "es_PA",
  },
  en: {
    label: "English",
    locale: "en-GB",
    title: "FIA'O | Keep your credit and store organized",
    description: "Organize customers, credit, payments and inventory in one place. Track balances, record transactions and review your business reports with FIA'O.",
    ogTitle: "FIA'O | Keep your credit and store organized",
    ogDescription: "Record credit and payments, organize customers and products, track inventory and review reports with FIA'O.",
    ogLocale: "en_GB",
  },
  "zh-Hans": {
    label: "简体中文",
    locale: "zh-CN",
    title: "FIA'O｜轻松管理店铺赊账与库存",
    description: "在同一个地方管理客户、赊账、收款和库存。查看欠款余额、登记交易，并掌握店铺经营情况。",
    ogTitle: "FIA'O｜轻松管理店铺赊账与库存",
    ogDescription: "登记赊账与收款，管理客户和商品，掌握库存，并查看经营报表。",
    ogLocale: "zh_CN",
  },
  "zh-Hant-TW": {
    label: "繁體中文（台灣）",
    compactLabel: "繁體中文",
    locale: "zh-TW",
    title: "FIA'O｜輕鬆管理店鋪賒帳與庫存",
    description: "在同一處管理客戶、賒帳、收款和庫存。查看欠款餘額、登記交易，並掌握店鋪營運情況。",
    ogTitle: "FIA'O｜輕鬆管理店鋪賒帳與庫存",
    ogDescription: "登記賒帳與收款，管理客戶和商品，掌握庫存，並查看營運報表。",
    ogLocale: "zh_TW",
  },
};

export const SUPPORTED_LANGUAGES = Object.keys(LANGUAGE_METADATA);
export const LANGUAGE_OPTIONS = SUPPORTED_LANGUAGES.map((value) => ({
  value,
  label: LANGUAGE_METADATA[value].label,
  compactLabel: LANGUAGE_METADATA[value].compactLabel ?? LANGUAGE_METADATA[value].label,
}));

export function getLanguageMetadata(language) {
  return LANGUAGE_METADATA[language] || LANGUAGE_METADATA.es;
}
