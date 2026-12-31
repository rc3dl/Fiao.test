// Textos del recorrido en español. El contenido original de tourSteps.js se mantiene en inglés.
export const TOUR_UI = {
  en: {
    guidedTour: "Guided tour",
    pageTour: "Tour of this page",
    pageTourDescription: "The screen you're on, in detail",
    fullTour: "Quick tour",
    fullTourDescription: "The essentials, about two minutes",
    startTour: "Start tour",
    maybeLater: "Maybe later",
    skipTour: "Skip tour",
    back: "Back",
    next: "Next",
    finish: "Finish",
    closeTour: "Close tour",
    loading: "Loading…",
    stepOf: (index, total) => `Step ${index} of ${total}`,
  },
  es: {
    guidedTour: "Recorrido guiado",
    pageTour: "Recorrido de esta página",
    pageTourDescription: "Esta pantalla, con detalle",
    fullTour: "Recorrido rápido",
    fullTourDescription: "Lo esencial, unos dos minutos",
    startTour: "Iniciar recorrido",
    maybeLater: "Quizás después",
    skipTour: "Saltar recorrido",
    back: "Anterior",
    next: "Siguiente",
    finish: "Finalizar",
    closeTour: "Cerrar recorrido",
    loading: "Cargando…",
    stepOf: (index, total) => `Paso ${index} de ${total}`,
  },
};

const TOUR_UI_ZH_HANS = {
  "guidedTour": "操作指南",
  "pageTour": "本页说明",
  "pageTourDescription": "详细了解当前页面",
  "fullTour": "快速导览",
  "fullTourDescription": "约两分钟，了解基本操作",
  "startTour": "开始导览",
  "maybeLater": "稍后再说",
  "skipTour": "跳过导览",
  "back": "上一步",
  "next": "下一步",
  "finish": "完成",
  "closeTour": "关闭导览",
  "loading": "正在加载…",
  "stepOf": "第 {index} 步，共 {total} 步"
};
const TOUR_UI_ZH_HANT_TW = {
  "guidedTour": "操作指南",
  "pageTour": "本頁說明",
  "pageTourDescription": "詳細瞭解目前頁面",
  "fullTour": "快速導覽",
  "fullTourDescription": "約兩分鐘，瞭解基本操作",
  "startTour": "開始導覽",
  "maybeLater": "稍後再說",
  "skipTour": "跳過導覽",
  "back": "上一步",
  "next": "下一步",
  "finish": "完成",
  "closeTour": "關閉導覽",
  "loading": "正在載入…",
  "stepOf": "第 {index} 步，共 {total} 步"
};
const CHAPTERS_ZH_HANS = {
  "Welcome": "欢迎",
  "Navigation": "导航",
  "Dashboard": "经营概览",
  "Clients": "客户",
  "Credit": "赊账",
  "Products": "商品",
  "Reports": "报表",
  "Profile": "个人资料",
  "Contact": "联系我们",
  "Done": "完成"
};
const CHAPTERS_ZH_HANT_TW = {
  "Welcome": "歡迎",
  "Navigation": "導覽",
  "Dashboard": "營運總覽",
  "Clients": "客戶",
  "Credit": "賒帳",
  "Products": "商品",
  "Reports": "報表",
  "Profile": "個人資料",
  "Contact": "聯絡我們",
  "Done": "完成"
};
const STEPS_ZH_HANS = {
  "welcome": {
    "title": "欢迎使用 FIA'O！👋",
    "body": "先了解最基本的操作：添加客户、登记一笔赊账，以及登记一笔收款。整个介绍约需两分钟，你也可以随时跳过。",
    "tip": "点击顶部栏的“？”按钮，可以随时重新查看本教程，或了解当前页面的详细说明。",
    "nativeTip": "点击右下角的“更多”，可以重新查看本教程，或了解当前页面的详细说明。"
  },
  "nav-links": {
    "title": "导航栏",
    "body": "你可以从这里进入主要功能：主页（经营概览）、赊账、商品、客户、报表和联系我们。黄色标签表示当前所在页面。",
    "mobileBody": "打开此菜单，可前往主页、赊账、商品、客户、报表、联系我们和个人资料。黄色选项表示当前页面。",
    "nativeBody": "使用底部导航栏可切换主页、赊账、客户和商品。“更多”中还有报表、联系我们、个人资料和设置。"
  },
  "bell": {
    "title": "通知",
    "body": "铃铛会提醒你留意逾期账款和库存不足的商品。数字表示需要处理的提醒数量。点击铃铛可查看列表并前往对应页面。",
    "tip": "你可以在“个人资料”中关闭提醒。"
  },
  "dash-stats": {
    "title": "店铺经营数据一览",
    "body": "“待收欠款”显示客户尚未付清的总金额，旁边的进度条表示其中已有多少逾期。“今日收款”统计今天收到的款项；“有欠款的客户”显示目前仍欠款的人数。",
    "tip": "每次登记赊账或收款后，数据都会更新。"
  },
  "dash-collect": {
    "title": "待收款客户",
    "body": "这里会列出尚有欠款的客户：先显示已逾期的，再显示今天和未来几天到期的款项。点击客户姓名即可登记收款。"
  },
  "dash-activity": {
    "title": "最近活动",
    "body": "这里按时间从新到旧显示你最近登记的赊账和收款，方便你查看近期发生的交易。"
  },
  "dash-quick": {
    "title": "常用操作",
    "body": "使用“登记赊账”或“登记收款”，即可直接打开账目表单：选择客户、输入金额并保存。"
  },
  "clients-new": {
    "title": "添加客户",
    "body": "先填写客户姓名即可。添加电话号码后，便可为该客户准备 WhatsApp 付款提醒。你也可以设置客户专属赊账额度；留空则使用店铺默认额度。"
  },
  "clients-search": {
    "title": "快速查找客户",
    "body": "输入姓名或电话号码进行搜索，列表会随着输入内容自动更新。"
  },
  "clients-filters": {
    "title": "按欠款状态筛选",
    "body": "“全部”显示所有客户；“无欠款”表示目前没有欠款；“待收款”表示仍有欠款但尚未逾期；“已逾期”表示付款到期日已经过去。"
  },
  "clients-table": {
    "title": "客户情况一览",
    "body": "每张客户卡片都会显示欠款金额及是否有逾期款项。点击卡片可打开客户账目；点击铅笔图标可编辑资料或归档客户。",
    "tip": "客户仍有欠款时无法归档。请先登记收款。",
    "fallback": {
      "body": "添加客户后，你就能查看每位客户的欠款金额和逾期情况。点击卡片可打开账目，点击铅笔图标可编辑资料。",
      "title": "你的客户会显示在这里"
    }
  },
  "clients-reminder": {
    "title": "付款提醒",
    "body": "当客户仍有欠款时，FIA'O 会准备一条 WhatsApp 消息，其中包含客户姓名、欠款金额和店铺名称。请先检查消息，再点击按钮打开 WhatsApp；是否发送由你决定。",
    "missingBody": "打开有欠款客户的账目，点击“通过 WhatsApp 提醒”。检查消息内容后，再由你发送。"
  },
  "clients-collections": {
    "title": "友好收款提醒",
    "body": "这里优先显示已逾期的客户，其次显示即将到期的客户。点击客户即可准备付款提醒。"
  },
  "credit-customer": {
    "title": "选择客户",
    "body": "先选择客户，欠款金额较高的客户会优先显示。你也可以按姓名或电话号码搜索。选择后即可查看该客户的欠款、交易记录，以及登记赊账和收款的表单。",
    "fallback": {
      "body": "请先添加第一位客户。之后即可查看其欠款、交易记录，并登记赊账和收款。",
      "title": "请先添加第一位客户"
    }
  },
  "credit-card": {
    "title": "欠款与赊账额度",
    "body": "这里显示客户目前的欠款，以及距离赊账额度上限还剩多少可用额度。若有逾期款项，红色提示会显示逾期金额。你也可以在这里准备 WhatsApp 提醒或编辑客户资料。"
  },
  "credit-block": {
    "title": "超额赊账拦截",
    "body": "开启后，如果新增赊账会使客户欠款超过额度上限，FIA'O 就会阻止该笔记录。你也可以在“个人资料”中调整此设置。",
    "tip": "此规则也会在服务器端执行，不只是界面上的提示。"
  },
  "credit-history": {
    "title": "客户账目记录",
    "body": "这里按时间从新到旧显示所有赊账和收款记录。每笔收款会优先抵扣最早登记的赊账。每笔赊账都会显示已结清、待收款或已逾期状态，以及到期日。",
    "tip": "已登记的交易不能直接编辑或删除。如果记录有误，请打开历史记录下方的“记录错误了吗？”；不同情况有不同的处理方式。"
  },
  "credit-fix": {
    "title": "如果记录有误",
    "body": "**少记了：** 补记遗漏的部分。\n\n**收款记多了：** 按差额新增一笔赊账，并使用原欠款的到期日。\n\n**赊账记多了、重复登记或记到了其他客户：** 请先打开此列表再操作，因为用收款抵消会改变你的报表。",
  },
  "credit-new": {
    "title": "登记赊账",
    "body": "输入金额，也可以填写客户购买的商品说明。保存前，系统会显示客户登记后将欠下的金额。若要使用默认付款期限，请将到期日留空。",
    "tip": "你也可以在“商品”页面直接从库存登记赊账销售。"
  },
  "credit-payment": {
    "title": "登记收款",
    "body": "选择“部分收款”并输入金额，或选择“全额收款”以结清欠款。收款金额不能超过客户当前的欠款。"
  },
  "products-tabs": {
    "title": "两个标签页",
    "body": "在“库存”标签页管理商品；在“登记赊账销售”标签页，可直接从库存选择商品进行赊账销售。"
  },
  "products-search": {
    "title": "搜索商品",
    "body": "你可以按商品名称或类别搜索，两个标签页都支持搜索。"
  },
  "products-grid": {
    "title": "我的库存",
    "body": "每张商品卡片都会显示售价和剩余库存。库存达到提醒阈值时，数量会以红色标示并显示提醒。点击铅笔可编辑商品；点击垃圾桶可将商品从库存中移除，但不会删除过去的销售记录。",
    "tip": "库存不足的商品也会显示在通知铃铛和经营概览中。"
  },
  "products-add": {
    "title": "添加商品",
    "body": "填写商品名称、类别、售价、计量单位、库存数量和库存提醒阈值。你也可以粘贴商品图片链接。"
  },
  "products-sale": {
    "title": "从库存登记赊账销售",
    "body": "选择客户，使用“+”和“−”调整商品数量，系统会按商品售价计算总额。确认后，系统会登记客户欠款并扣减库存。如果库存不足或超过赊账额度，整笔交易都不会保存。"
  },
  "reports-filters": {
    "title": "选择分析范围",
    "body": "选择预设期间或自定义日期范围，也可以按客户或状态筛选。选择后，报表会自动更新。"
  },
  "reports-cards": {
    "title": "关键数据",
    "body": "“当前待收欠款”与经营概览显示的金额相同，并分为已逾期和未逾期两部分。旁边显示所选期间内的收款、赊账和新增客户数量。"
  },
  "reports-chart": {
    "title": "赊账与收款趋势",
    "body": "柱状图按周比较登记的赊账金额、收到的款项和逾期金额；日期范围较长时则按月显示。"
  },
  "reports-status": {
    "title": "赊账状态",
    "body": "显示本期间登记的赊账金额中，已有多少结清、多少仍待收款，以及多少已经逾期。"
  },
  "reports-table": {
    "title": "全部交易",
    "body": "按页显示所选期间内的赊账和收款记录。收款金额以负数显示，用来表示它会减少欠款。"
  },
  "reports-export": {
    "title": "导出报表",
    "body": "将当前查看的报表内容导出为 Excel 或 PDF，方便保存或交给会计人员。"
  },
  "profile-info": {
    "title": "店铺信息",
    "body": "在这里查看和更新姓名、店铺名称、电话号码、RUC 和地址。店铺名称会显示在发给客户的提醒消息中，请保持准确。"
  },
  "profile-rules": {
    "title": "赊账规则",
    "body": "设置默认赊账额度、付款期限，以及是否启用超额赊账拦截。这些规则适用于没有单独额度的客户。"
  },
  "profile-account": {
    "title": "账户与通知",
    "body": "你可以开启或关闭通知、重新查看使用教程；如果是在共用设备上使用 FIA'O，请在离开前退出账号。"
  },
  "contact-faq": {
    "title": "常见问题解答",
    "body": "这里整理了 FIA'O 的常见问题，也会说明目前尚未提供的功能。"
  },
  "contact-form": {
    "title": "联系我们",
    "body": "你可以在这里发送问题或建议。姓名和电子邮箱会自动填入，我们会通过电子邮件回复。"
  },
  "done": {
    "title": "现在可以开始使用了！",
    "body": "建议按这个简单流程使用：\n\n**1.** 添加客户。\n\n**2.** 每次发生赊账或收款时及时登记。\n\n**3.** 每天查看经营概览，了解哪些客户需要付款。",
    "tip": "点击顶部栏的“？”按钮，可以随时重新查看本教程。",
    "nativeTip": "你可以随时从“更多”菜单重新查看本教程。"
  }
};
const STEPS_ZH_HANT_TW = {
  "welcome": {
    "title": "歡迎使用 FIA'O！👋",
    "body": "先瞭解最基本的操作：新增客戶、登記一筆賒帳，以及登記一筆收款。整個介紹約需兩分鐘，你也可以隨時跳過。",
    "tip": "點選頂端列的「？」按鈕，可以隨時重新查看本教學，或瞭解目前頁面的詳細說明。",
    "nativeTip": "點選右下角的「更多」，可以重新查看本教學，或瞭解目前頁面的詳細說明。"
  },
  "nav-links": {
    "title": "導覽列",
    "body": "你可以從這裡進入主要功能：首頁（營運概覽）、賒帳、商品、客戶、報表和聯絡我們。黃色標籤表示目前所在頁面。",
    "mobileBody": "開啟此選單，可前往首頁、賒帳、商品、客戶、報表、聯絡我們和個人資料。黃色選項表示目前頁面。",
    "nativeBody": "使用底部導覽列可切換首頁、賒帳、客戶和商品。「更多」中還有報表、聯絡我們、個人資料和設定。"
  },
  "bell": {
    "title": "通知",
    "body": "鈴鐺會提醒你留意逾期帳款和庫存不足的商品。數字表示需要處理的提醒數量。點選鈴鐺可查看清單並前往對應頁面。",
    "tip": "你可以在「個人資料」中關閉提醒。"
  },
  "dash-stats": {
    "title": "店鋪營運數據一覽",
    "body": "「待收欠款」顯示客戶尚未付清的總金額，旁邊的進度條表示其中已有多少逾期。「今日收款」統計今天收到的款項；「有欠款的客戶」顯示目前仍欠款的人數。",
    "tip": "每次登記賒帳或收款後，資料都會更新。"
  },
  "dash-collect": {
    "title": "待收款客戶",
    "body": "這裡會列出尚有欠款的客戶：先顯示已逾期的，再顯示今天和未來幾天到期的款項。點選客戶姓名即可登記收款。"
  },
  "dash-activity": {
    "title": "最近交易",
    "body": "這裡按時間由新到舊顯示你最近登記的賒帳和收款，方便你查看近期發生的交易。"
  },
  "dash-quick": {
    "title": "常用操作",
    "body": "使用「登記賒帳」或「登記收款」，即可直接開啟帳目表單：選擇客戶、輸入金額並儲存。"
  },
  "clients-new": {
    "title": "新增客戶",
    "body": "先填寫客戶姓名即可。新增電話號碼後，便可為該客戶準備 WhatsApp 付款提醒。你也可以設定客戶專屬賒帳額度；留空則使用店鋪預設額度。"
  },
  "clients-search": {
    "title": "快速搜尋客戶",
    "body": "輸入姓名或電話號碼進行搜尋，清單會隨著輸入內容自動更新。"
  },
  "clients-filters": {
    "title": "依欠款狀態篩選",
    "body": "「全部」顯示所有客戶；「無欠款」表示目前沒有欠款；「待收款」表示仍有欠款但尚未逾期；「已逾期」表示付款到期日已經過去。"
  },
  "clients-table": {
    "title": "客戶狀況一覽",
    "body": "每張客戶卡片都會顯示欠款金額及是否有逾期款項。點選卡片可開啟客戶帳目；點選鉛筆圖示可編輯資料或封存客戶。",
    "tip": "客戶仍有欠款時無法封存。請先登記收款。",
    "fallback": {
      "body": "新增客戶後，你就能查看每位客戶的欠款金額和逾期情況。點選卡片可開啟帳目，點選鉛筆圖示可編輯資料。",
      "title": "你的客戶會顯示在這裡"
    }
  },
  "clients-reminder": {
    "title": "付款提醒",
    "body": "當客戶仍有欠款時，FIA'O 會準備一則 WhatsApp 訊息，其中包含客戶姓名、欠款金額和店鋪名稱。請先檢查訊息，再點選按鈕開啟 WhatsApp；是否傳送由你決定。",
    "missingBody": "開啟有欠款客戶的帳目，點選「透過 WhatsApp 提醒」。檢查訊息內容後，再由你傳送。"
  },
  "clients-collections": {
    "title": "友善收款提醒",
    "body": "這裡優先顯示已逾期的客戶，其次顯示即將到期的客戶。點選客戶即可準備付款提醒。"
  },
  "credit-customer": {
    "title": "選擇客戶",
    "body": "先選擇客戶，欠款金額較高的客戶會優先顯示。你也可以依姓名或電話號碼搜尋。選擇後即可查看該客戶的欠款、交易紀錄，以及登記賒帳和收款的表單。",
    "fallback": {
      "body": "請先新增第一位客戶。之後即可查看其欠款、交易紀錄，並登記賒帳和收款。",
      "title": "請先新增第一位客戶"
    }
  },
  "credit-card": {
    "title": "欠款與賒帳額度",
    "body": "這裡顯示客戶目前的欠款，以及距離賒帳額度上限還剩多少可用額度。若有逾期款項，紅色提示會顯示逾期金額。你也可以在這裡準備 WhatsApp 提醒或編輯客戶資料。"
  },
  "credit-block": {
    "title": "超額賒帳攔截",
    "body": "開啟後，如果新增賒帳會使客戶欠款超過額度上限，FIA'O 就會阻止該筆紀錄。你也可以在「個人資料」中調整此設定。",
    "tip": "此規則也會在伺服器端執行，不只是介面上的提示。"
  },
  "credit-history": {
    "title": "客戶帳目紀錄",
    "body": "這裡按時間由新到舊顯示所有賒帳和收款紀錄。每筆收款會優先抵扣最早登記的賒帳。每筆賒帳都會顯示已結清、待收款或已逾期狀態，以及到期日。",
    "tip": "已登記的交易不能直接編輯或刪除。如果紀錄有誤，請開啟歷史紀錄下方的「記錯資料了嗎？」；不同情況有不同的處理方式。"
  },
  "credit-fix": {
    "title": "如果紀錄有誤",
    "body": "**少記了：** 補記遺漏的部分。\n\n**收款記多了：** 按差額新增一筆賒帳，並使用原欠款的到期日。\n\n**賒帳記多了、重複登記或記到了其他客戶：** 請先開啟此清單再操作，因為用收款抵銷會改變你的報表。",
  },
  "credit-new": {
    "title": "登記賒帳",
    "body": "輸入金額，也可以填寫客戶購買的商品說明。儲存前，系統會顯示客戶登記後將欠下的金額。若要使用預設付款期限，請將到期日留空。",
    "tip": "你也可以在「商品」頁面直接從庫存登記賒帳銷售。"
  },
  "credit-payment": {
    "title": "登記收款",
    "body": "選擇「部分收款」並輸入金額，或選擇「全額收款」以結清欠款。收款金額不能超過客戶目前的欠款。"
  },
  "products-tabs": {
    "title": "兩個分頁",
    "body": "在「庫存」分頁管理商品；在「登記賒帳銷售」分頁，可直接從庫存選擇商品進行賒帳銷售。"
  },
  "products-search": {
    "title": "搜尋商品",
    "body": "你可以依商品名稱或類別搜尋，兩個分頁都支援搜尋。"
  },
  "products-grid": {
    "title": "我的庫存",
    "body": "每張商品卡片都會顯示售價和剩餘庫存。庫存達到提醒門檻時，數量會以紅色標示並顯示提醒。點選鉛筆可編輯商品；點選垃圾桶可將商品從庫存中移除，但不會刪除過去的銷售紀錄。",
    "tip": "庫存不足的商品也會顯示在通知鈴鐺和營運總覽中。"
  },
  "products-add": {
    "title": "新增商品",
    "body": "填寫商品名稱、類別、售價、計量單位、庫存數量和庫存提醒門檻。你也可以貼上商品圖片連結。"
  },
  "products-sale": {
    "title": "從庫存登記賒帳銷售",
    "body": "選擇客戶，使用「+」和「−」調整商品數量，系統會依商品售價計算總額。確認後，系統會登記客戶欠款並扣減庫存。如果庫存不足或超過賒帳額度，整筆交易都不會儲存。"
  },
  "reports-filters": {
    "title": "選擇分析範圍",
    "body": "選擇預設期間或自訂日期範圍，也可以依客戶或狀態篩選。選擇後，報表會自動更新。"
  },
  "reports-cards": {
    "title": "關鍵數據",
    "body": "「目前待收欠款」與營運總覽顯示的金額相同，並分為已逾期和未逾期兩部分。旁邊顯示所選期間內的收款、賒帳和新增客戶數量。"
  },
  "reports-chart": {
    "title": "賒帳與收款趨勢",
    "body": "長條圖按週比較登記的賒帳金額、收到的款項和逾期金額；日期範圍較長時則按月顯示。"
  },
  "reports-status": {
    "title": "賒帳狀態",
    "body": "顯示本期間登記的賒帳金額中，已有多少結清、多少仍待收款，以及多少已經逾期。"
  },
  "reports-table": {
    "title": "全部交易",
    "body": "分頁顯示所選期間內的賒帳和收款紀錄。收款金額以負數顯示，表示它會減少欠款。"
  },
  "reports-export": {
    "title": "匯出報表",
    "body": "將目前檢視的報表內容匯出為 Excel 或 PDF，方便保存或交給會計人員。"
  },
  "profile-info": {
    "title": "店鋪資訊",
    "body": "在這裡查看和更新姓名、店鋪名稱、電話號碼、RUC 和地址。店鋪名稱會顯示在傳給客戶的提醒訊息中，請保持正確。"
  },
  "profile-rules": {
    "title": "賒帳規則",
    "body": "設定預設賒帳額度、付款期限，以及是否啟用超額賒帳攔截。這些規則適用於沒有個別額度的客戶。"
  },
  "profile-account": {
    "title": "帳戶與通知",
    "body": "你可以開啟或關閉通知、重新查看使用教學；如果是在共用裝置上使用 FIA'O，請在離開前登出帳戶。"
  },
  "contact-faq": {
    "title": "常見問題解答",
    "body": "這裡整理了 FIA'O 的常見問題，也會說明目前尚未提供的功能。"
  },
  "contact-form": {
    "title": "聯絡我們",
    "body": "你可以在這裡傳送問題或建議。姓名和電子郵件會自動填入，我們會透過電子郵件回覆。"
  },
  "done": {
    "title": "現在可以開始使用了！",
    "body": "建議依照這個簡單流程使用：\n\n**1.** 新增客戶。\n\n**2.** 每次發生賒帳或收款時及時登記。\n\n**3.** 每天查看營運總覽，瞭解哪些客戶需要付款。",
    "tip": "點選頂端列的「？」按鈕，可以隨時重新查看本教學。",
    "nativeTip": "你可以隨時從「更多」選單重新查看本教學。"
  }
};

const CHAPTERS_ES = {
  Welcome: "Bienvenida",
  Navigation: "Navegación",
  Dashboard: "Panel principal",
  Clients: "Clientes",
  Credit: "Fiados",
  Products: "Productos",
  Reports: "Informes",
  Profile: "Perfil",
  Contact: "Contacto",
  Done: "Final",
};

const STEPS_ES = {
  welcome: {
    title: "¡Te damos la bienvenida a FIA'O! 👋",
    body: "Veamos lo esencial: **agregar un cliente**, **anotar un fiado** y **registrar un pago**. Toma unos dos minutos y puedes saltarlo cuando quieras.",
    tip: "Con el botón ? de la barra superior lo repites, o ves con más detalle la página en la que estás.",
    nativeTip: "Desde Más (abajo a la derecha) lo repites, o ves con más detalle la página en la que estás.",
  },
  "nav-links": {
    title: "Barra de navegación",
    body: "Desde aquí puedes entrar a las secciones principales: **Inicio** (tu panel), **Fiados**, **Productos**, **Clientes**, **Informes** y **Contacto**. La pestaña amarilla indica dónde estás.",
    mobileBody: "Abre este menú para ir a **Inicio**, **Fiados**, **Productos**, **Clientes**, **Informes**, **Contacto** y tu **Perfil**. La opción amarilla indica la página actual.",
    nativeBody: "Con esta barra te mueves entre **Inicio**, **Fiados**, **Clientes** y **Productos**. **Más** abre Informes, Contacto, tu Perfil y los ajustes. La opción amarilla indica la página actual.",
  },
  bell: {
    title: "Notificaciones",
    body: "La campana te avisa sobre **cuentas vencidas** y **productos con pocas existencias**. El número indica cuántos asuntos requieren tu atención. Tócala para ver la lista e ir directamente al problema.",
    tip: "Puedes desactivar las alertas desde Perfil.",
  },
  "dash-stats": {
    title: "Tus números de un vistazo",
    body: "La **Deuda pendiente** muestra cuánto te deben los clientes, y la barra, qué parte ya está **vencida**. **Pagos de hoy** suma lo que has cobrado durante el día y **Clientes con deuda** cuenta a quienes te deben.",
    tip: "Los datos se actualizan cada vez que registras un fiado o un pago.",
  },
  "dash-collect": {
    title: "A quién cobrar",
    body: "Aquí aparecen los clientes que te deben, primero los **atrasados**, después lo que vence hoy y en los próximos días. Pulsa un nombre para registrar su pago.",
  },
  "dash-activity": {
    title: "Actividad reciente",
    body: "Muestra los últimos fiados y pagos que registraste, ordenados del más reciente al más antiguo, para que sepas qué ha ocurrido.",
  },
  "dash-quick": {
    title: "Lo que más haces",
    body: "**Anotar fiado** y **Registrar pago** te llevan directo a la libreta: eliges al cliente, escribes el monto y guardas.",
  },
  "clients-new": {
    title: "Agregar un cliente",
    body: "Comienza aquí. Solo necesitas un **nombre**; agrega un **número de teléfono** para enviar recordatorios por WhatsApp. También puedes asignarle un **límite de crédito** propio: déjalo vacío para utilizar el límite predeterminado.",
  },
  "clients-search": {
    title: "Encuentra a alguien rápidamente",
    body: "Busca por **nombre** o **número de teléfono**. La lista se actualiza mientras escribes.",
  },
  "clients-filters": {
    title: "Filtrar por estado",
    body: "**Todos** muestra a todos los clientes. **Al día** significa que no tienen deuda; **Pendiente**, que deben dinero pero aún no está vencido; y **Vencido**, que ya pasó la fecha de pago.",
  },
  "clients-table": {
    title: "Todos tus clientes de un vistazo",
    body: "Cada tarjeta dice cuánto **debe** el cliente y si algo está **vencido**. Tócala para abrir su **cuenta**; con el **lápiz** editas sus datos o lo archivas.",
    tip: "Un cliente que todavía debe dinero no puede archivarse. Primero registra su pago.",
    fallback: {
      title: "Tus clientes aparecerán aquí",
      body: "Cuando agregues clientes, verás cuánto **debe** cada uno y si algo está **vencido**. Toca una tarjeta para abrir su **cuenta**, o el **lápiz** para editar sus datos.",
    },
  },
  "clients-reminder": {
    title: "Recordatorios de pago",
    body: "Cuando alguien te debe dinero, FIA'O prepara un **mensaje de WhatsApp** con su nombre, el monto y el nombre de tu negocio. Revísalo y pulsa el botón para abrir WhatsApp con el mensaje listo; solo tendrás que enviarlo.",
    missingBody: "Abre la cuenta de un cliente que te deba y pulsa **Recordar por WhatsApp**: el mensaje sale listo con su nombre y el monto. Tú lo revisas y lo envías.",
  },
  "clients-collections": {
    title: "Cobros amigables",
    body: "Aquí aparecen los clientes que más necesitan un recordatorio: primero los **atrasados** y después los que están por vencer. Pulsa uno para preparar su mensaje.",
  },
  "credit-customer": {
    title: "¿De quién es la cuenta?",
    body: "Empieza por elegir al cliente: primero sale quien más debe, y puedes **buscar** por nombre o teléfono. Se abre su cuenta con su **deuda**, su **historial** y el formulario para registrar **fiados** y **pagos**.",
    fallback: {
      title: "Agrega tu primer cliente",
      body: "Esta página funciona cliente por cliente. Pulsa **Nuevo cliente** para crear el primero: podrás consultar su deuda, su historial y los formularios para registrar fiados y pagos.",
    },
  },
  "credit-card": {
    title: "Deuda y límite de crédito",
    body: "Cuánto **debe** el cliente y cuánto tiene **disponible** antes de llegar a su límite. Si una parte está vencida, un aviso rojo dice cuánto. Desde aquí también puedes **recordarle** por WhatsApp o **editar** sus datos.",
  },
  "credit-block": {
    title: "Bloqueo automático",
    body: "Cuando está activado, FIA'O **rechaza cualquier fiado nuevo** que haga que el cliente supere su límite. Es el mismo ajuste que encontrarás en Perfil.",
    tip: "La regla también se aplica en la base de datos, no solamente en la pantalla.",
  },
  "credit-history": {
    title: "Historial de deuda",
    body: "Aquí aparecen todos los fiados y pagos, empezando por el más reciente. **Los pagos cubren primero el fiado más antiguo.** Cada fiado muestra si está **Pagado**, **Pendiente** o **Vencido**, junto con su fecha de pago.",
    tip: "Lo anotado no se edita ni se borra. Si te equivocas, abre **¿Te equivocaste al anotar?** debajo del historial: cada caso se arregla distinto.",
  },
  "credit-fix": {
    title: "Si te equivocaste al anotar",
    body: "**De menos:** anota lo que faltó.\n\n**Un pago de más:** anota un fiado por la diferencia, con la fecha de pago que tenía la deuda.\n\n**Un fiado de más, repetido o a otro cliente:** abre esta lista antes de hacer nada, porque compensarlo con un pago cambia tus informes.",
  },
  "credit-new": {
    title: "Registrar un fiado",
    body: "Introduce el **monto** y, si quieres, una descripción de **lo que se llevó el cliente**. Antes de guardar ves cuánto **quedará debiendo**. Deja vacía la fecha de vencimiento para utilizar los días predeterminados para pagar.",
    tip: "También puedes vender al crédito directamente desde tu inventario en **Productos**.",
  },
  "credit-payment": {
    title: "Registrar un pago",
    body: "Elige **Parcial** para introducir cualquier monto o **Completo** para saldar todo. El pago nunca puede superar lo que el cliente debe.",
  },
  "products-tabs": {
    title: "Dos pestañas",
    body: "En **Inventario** administras tus productos. En **Registrar venta fiada** puedes vender a crédito directamente desde el inventario.",
  },
  "products-search": {
    title: "Buscar productos",
    body: "Busca productos por **nombre** o **categoría**. La búsqueda funciona en ambas pestañas.",
  },
  "products-grid": {
    title: "Tu inventario",
    body: "Cada ficha muestra el **precio** y lo que **queda**. Cuando un producto alcanza el nivel de alerta, sus existencias se marcan en **rojo** y aparece un aviso arriba. El **lápiz** cambia sus datos; la **papelera** lo quita del inventario, pero conserva las ventas anteriores.",
    tip: "Los productos con pocas existencias también aparecen en la campana y en el panel principal.",
  },
  "products-add": {
    title: "Agregar un producto",
    body: "Indica el **nombre**, la **categoría**, el **precio**, cómo se vende (unidad, lb, kg…), las **existencias** y el nivel en el que quieres recibir una alerta. También puedes pegar un enlace a una imagen.",
  },
  "products-sale": {
    title: "Vender fiado desde el inventario",
    body: "Selecciona el **cliente**, agrega productos con **+** y **−**, y el total se calcula con sus precios. Al confirmar, se registra la deuda **y** se descuentan las existencias. Si ocurre un error (por ejemplo, falta de inventario o se supera el límite), **no se guarda nada**.",
  },
  "reports-filters": {
    title: "Elige qué analizar",
    body: "Selecciona un **período** predeterminado o establece tus propias fechas. También puedes filtrar por **un cliente** o por **estado**. La página se actualiza al elegir.",
  },
  "reports-cards": {
    title: "Cifras principales",
    body: "**Te deben hoy** es la misma cifra del panel, separada en lo que ya **venció** y lo que está **a tiempo**. Al lado, lo que pasó en el período que elegiste: lo **cobrado**, lo **fiado** y los **clientes nuevos**.",
  },
  "reports-chart": {
    title: "Fiados y pagos a lo largo del tiempo",
    body: "Las barras comparan el **crédito que registraste**, los **pagos que recibiste** y los montos **vencidos**, semana a semana (o mes a mes en períodos largos).",
  },
  "reports-status": {
    title: "Estado de los créditos",
    body: "Muestra qué parte del crédito registrado durante el período ya fue **pagada**, sigue **pendiente** o está **vencida**.",
  },
  "reports-table": {
    title: "Todas las transacciones",
    body: "Consulta una lista paginada de todos los fiados y pagos del período. Los **pagos** aparecen con un signo negativo.",
  },
  "reports-export": {
    title: "Exportar tus informes",
    body: "Descarga exactamente la información que estás viendo en un archivo de **Excel** o **PDF**, ideal para tus registros o para tu contador.",
  },
  "profile-info": {
    title: "Información del negocio",
    body: "Aquí puedes consultar y actualizar tu nombre, **nombre del negocio**, teléfono, RUC y dirección. El nombre del negocio aparece en los recordatorios que envías a tus clientes; mantenlo actualizado.",
  },
  "profile-rules": {
    title: "Reglas de crédito",
    body: "Configura el **límite de crédito predeterminado**, los **días para pagar** y si el **bloqueo automático** está activado. Estas reglas se aplican a los clientes que no tienen un límite propio.",
  },
  "profile-account": {
    title: "Cuenta y notificaciones",
    body: "Activa o desactiva la **campana de notificaciones**, repite este recorrido y **cierra sesión** cuando termines de usar FIA'O en un dispositivo compartido.",
  },
  "contact-faq": {
    title: "Respuestas rápidas",
    body: "Aquí encontrarás preguntas frecuentes sobre el funcionamiento de FIA'O, respondidas con claridad, incluso sobre las funciones que todavía no están disponibles.",
  },
  "contact-form": {
    title: "Ponte en contacto",
    body: "Envía un mensaje con tus preguntas o ideas. Tu **nombre** y **correo electrónico** aparecen completados, y te responderemos por correo.",
  },
  done: {
    title: "¡Ya estás listo para comenzar!",
    body: "Una rutina sencilla:\n\n**1.** Agrega tus clientes.\n\n**2.** Registra los fiados y pagos a medida que ocurren.\n\n**3.** Revisa el panel principal todos los días para saber a quién cobrar.",
    tip: "Puedes repetir el recorrido cuando quieras con el botón ? de la barra superior.",
    nativeTip: "Puedes repetir el recorrido cuando quieras desde Más.",
  },
};

export function getTourUi(language = "en") {
  if (language === "zh-Hans") return { ...TOUR_UI.en, ...TOUR_UI_ZH_HANS, stepOf: (index, total) => `第 ${index} 步，共 ${total} 步` };
  if (language === "zh-Hant-TW") return { ...TOUR_UI.en, ...TOUR_UI_ZH_HANT_TW, stepOf: (index, total) => `第 ${index} 步，共 ${total} 步` };
  return TOUR_UI[language === "es" ? "es" : "en"];
}

export function localizeTourStep(step, language = "en") {
  if (language === "en") return step;
  const chapters = language === "es" ? CHAPTERS_ES : language === "zh-Hans" ? CHAPTERS_ZH_HANS : language === "zh-Hant-TW" ? CHAPTERS_ZH_HANT_TW : null;
  const dictionary = language === "es" ? STEPS_ES : language === "zh-Hans" ? STEPS_ZH_HANS : language === "zh-Hant-TW" ? STEPS_ZH_HANT_TW : null;
  if (!dictionary) return step;
  const translated = dictionary[step.id] || {};
  const { fallbackBody: _fallbackBody, ...stepText } = translated;
  return {
    ...step,
    chapter: chapters?.[step.chapter] || step.chapter,
    title: stepText.title || step.title,
    body: stepText.body || step.body,
    mobileBody: stepText.mobileBody || step.mobileBody,
    nativeBody: stepText.nativeBody || step.nativeBody,
    nativeTip: stepText.nativeTip || step.nativeTip,
    missingBody: stepText.missingBody || step.missingBody,
    tip: stepText.tip || step.tip,
    fallback: step.fallback || stepText.fallback ? { ...(step.fallback || {}), ...(stepText.fallback || {}) } : step.fallback,
  };
}
