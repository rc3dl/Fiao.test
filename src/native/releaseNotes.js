// Notas oficiales traducidas de las once versiones Android del catálogo de localización v5.
// No se escriben en app_releases: se seleccionan por versión mientras el esquema remoto siga siendo notes_es/notes_en.
const NOTES = {
  "zh-Hans": {
    "1.0.11": "新增三款主屏幕小组件：「快速记账」、「待收款项」和「今日概览」，选择时可先预览。你的数据会保留。",
    "1.0.10": "查看今天该向哪些客户收款、通过 WhatsApp 发送清晰的客户账目明细、将账本导出为 Excel、查看更完整的报表，以及使用更清晰的首页和历史记录。你的数据会保留。",
    "1.0.9": "提升离线销售和收款的安全性，支持使用 Google 或电子邮箱登录，并改进界面设计。你的数据会保留。",
    "1.0.8": "全新界面、显示待收欠款的主屏幕小组件、可选的每日提醒，以及可分享的报表。你的数据会保留。",
    "1.0.7": "FIA'O Android 应用更新。",
    "1.0.5": "FIA'O Android 应用更新。",
    "1.0.4": "FIA'O Android 应用更新。",
    "1.0.3": "FIA'O Android 应用更新。",
    "1.0.2": "FIA'O Android 应用更新。",
    "1.0.1": "FIA'O Android 应用更新。",
    "1.0.0": "FIA'O Android 应用首个版本。"
  },
  "zh-Hant-TW": {
    "1.0.11": "新增三款主畫面小工具：「快速記帳」、「待收款項」和「今日概覽」，選擇時可先預覽。你的資料會保留。",
    "1.0.10": "查看今天該向哪些客戶收款、透過 WhatsApp 傳送清楚的客戶帳目明細、將帳本匯出為 Excel、查看更完整的報表，以及使用更清楚的首頁和歷史紀錄。你的資料會保留。",
    "1.0.9": "提升離線銷售和收款的安全性，支援使用 Google 或電子郵件登入，並改進介面設計。你的資料會保留。",
    "1.0.8": "全新介面、顯示待收欠款的主畫面小工具、可選的每日提醒，以及可分享的報表。你的資料會保留。",
    "1.0.7": "FIA'O Android 應用程式更新。",
    "1.0.5": "FIA'O Android 應用程式更新。",
    "1.0.4": "FIA'O Android 應用程式更新。",
    "1.0.3": "FIA'O Android 應用程式更新。",
    "1.0.2": "FIA'O Android 應用程式更新。",
    "1.0.1": "FIA'O Android 應用程式更新。",
    "1.0.0": "FIA'O Android 應用程式首個版本。"
  }
};

const GENERIC = {
  "zh-Hans": "此版本包含 FIA'O 的更新。你的数据会保留。",
  "zh-Hant-TW": "此版本包含 FIA'O 的更新。你的資料會保留。"
};

/** Un mismo texto se usa en el aviso web, la hoja de sincronización y el instalador nativo. */
export function releaseNotes(release, language = "en") {
  if (!release) return "";
  if (language === "es") return release.notes_es?.trim() || "";
  if (language === "en") return release.notes_en?.trim() || "";
  if (language !== "zh-Hans" && language !== "zh-Hant-TW") return release.notes_en?.trim() || "";
  const supplied = language === "zh-Hans"
    ? release.notes_zh_hans
    : (release.notes_zh_hant_tw || release.notes_zh_hant);
  return supplied?.trim() || NOTES[language][release.version_name] || GENERIC[language];
}
