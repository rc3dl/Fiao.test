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
    "body": "先了解最基本的操作：**添加客户**、**记一笔赊账**和**登记一笔收款**。大约两分钟，想跳过也可以。",
    "tip": "点击顶部的“？”，可以随时重新看这个教程，或查看当前页面的详细说明。",
    "nativeTip": "点击右下角的“更多”，可以重新看这个教程，或查看当前页面的详细说明。"
  },
  "nav-links": {
    "title": "导航栏",
    "body": "在这里可以进入主要功能：**首页**（经营概览）、**赊账**、**商品**、**客户**、**报表**和**联系我们**。黄色标签是当前页面。",
    "mobileBody": "打开这个菜单，可以去**首页**、**赊账**、**商品**、**客户**、**报表**、**联系我们**和**个人资料**。黄色选项是当前页面。",
    "nativeBody": "底部导航栏可以切换**首页**、**赊账**、**客户**和**商品**。“**更多**”里有报表、联系我们、个人资料和设置。黄色是当前页面。"
  },
  "bell": {
    "title": "通知",
    "body": "铃铛会提醒你**逾期的账款**和**库存不多的商品**。数字是需要处理的事项数量。点一下铃铛，就能看到列表并直接跳到对应的地方。",
    "tip": "提醒可以在“个人资料”里关闭。"
  },
  "dash-stats": {
    "title": "你的数字一览",
    "body": "**待收欠款**是客户还没付清的总额，旁边的进度条显示其中有多少已经逾期。**今日收款**是今天收到的钱，**有欠款的客户**是还欠着钱的人数。",
    "tip": "每次登记赊账或收款后，数字都会更新。"
  },
  "dash-collect": {
    "title": "该找谁收款",
    "body": "这里列出还欠着钱的客户：先是**已逾期**的，然后是今天到期和之后几天到期的。点一下客户的名字，就能登记收款。"
  },
  "dash-activity": {
    "title": "最近记录",
    "body": "显示你最近登记的赊账和收款，从新到旧排列，方便你看到最近发生了什么。"
  },
  "dash-quick": {
    "title": "常用操作",
    "body": "“**登记赊账**”和“**登记收款**”会直接带你到账本：选客户、输入金额，保存即可。"
  },
  "clients-new": {
    "title": "添加客户",
    "body": "从这里开始。只需要填**姓名**；如果加上**电话**，就能用 WhatsApp 发送提醒。也可以设置客户自己的**赊账额度**，留空就用店铺的默认额度。"
  },
  "clients-search": {
    "title": "快速找到人",
    "body": "可以按**姓名**或**电话**搜索。边输入，列表边更新。"
  },
  "clients-filters": {
    "title": "按欠款状态筛选",
    "body": "“**全部**”显示所有客户。“**无欠款**”是目前没欠钱的；“**待收款**”是还欠着钱但还没逾期的；“**已逾期**”是付款日期已经过了的。"
  },
  "clients-table": {
    "title": "所有客户一目了然",
    "body": "每张卡片显示客户欠了多少，以及有没有逾期。点卡片可以打开**账目**；点**铅笔**可以修改资料或归档。",
    "tip": "还欠着钱的客户不能归档。请先登记收款。",
    "fallback": {
      "body": "添加客户后，你就能看到每个人欠多少、有没有逾期。点卡片打开**账目**，点**铅笔**修改资料。",
      "title": "你的客户会显示在这里"
    }
  },
  "clients-reminder": {
    "title": "付款提醒",
    "body": "客户还欠着钱时，FIA'O 会准备一条 **WhatsApp 消息**，写着客户的名字、欠款金额和你的店名。检查一下内容，点按钮打开 WhatsApp，然后由你发送。",
    "missingBody": "打开一位还欠钱的客户的账目，点“**用 WhatsApp 提醒**”。消息会自动写好客户名字和金额，你检查后再发送。"
  },
  "clients-collections": {
    "title": "友好收款提醒",
    "body": "这里优先显示**已逾期**的客户，然后是快到期的。点一下客户，就能准备付款提醒。"
  },
  "credit-customer": {
    "title": "这笔账是谁的？",
    "body": "先选客户，欠得多的会排在前面。也可以按姓名或电话**搜索**。选好后，你会看到他的**欠款**、**账目记录**，以及登记**赊账**和**收款**的表格。",
    "fallback": {
      "body": "这个页面是按客户来操作的。点“**新增客户**”添加第一位，之后就能看他的欠款和记录，并登记赊账和收款。",
      "title": "先添加第一位客户"
    }
  },
  "credit-card": {
    "title": "欠款和赊账额度",
    "body": "这里显示客户**现在欠多少**，以及离赊账额度上限还**剩多少可用额度**。如果有逾期的部分，红色提示会显示逾期金额。你也可以在这里准备 WhatsApp 提醒，或修改客户资料。"
  },
  "credit-block": {
    "title": "超额赊账拦截",
    "body": "开启后，如果新赊账会让客户超过额度，FIA'O 会**拒绝登记**。这个设置和“个人资料”里的是同一个。",
    "tip": "这条规则不只是界面上的提示，数据库里也会执行。"
  },
  "credit-history": {
    "title": "账目记录",
    "body": "这里是所有赊账和收款，从新到旧排列。**收款会先抵扣最早的赊账**。每笔赊账都标明是**已付清**、**待收款**还是**已逾期**，以及到期日。",
    "tip": "已登记的记录不能直接修改或删除。如果记错了，请打开账目记录下方的“**记错了吗？**”，不同情况有不同的处理办法。"
  },
  "credit-fix": {
    "title": "如果记错了",
    "body": "**少记了：** 补记漏掉的部分。\n\n**收款记多了：** 按差额新增一笔赊账，并使用原欠款的到期日。\n\n**赊账记多了、重复登记或记到了其他客户名下：** 请先打开此列表再操作，因为用收款抵消会改变你的报表。",
  },
  "credit-new": {
    "title": "登记赊账",
    "body": "输入**金额**，需要的话写下客户**买了什么**。保存前，会显示登记后他**将欠多少**。想用默认的付款期限，就把到期日留空。",
    "tip": "也可以在“**商品**”页面直接从库存登记赊账销售。"
  },
  "credit-payment": {
    "title": "登记收款",
    "body": "选“**部分收款**”就可以输入任意金额；选“**全额收款**”就一次结清。收款金额不能超过客户现在欠的钱。"
  },
  "products-tabs": {
    "title": "两个标签",
    "body": "在“**库存**”里管理商品。在“**登记赊账销售**”里，可以直接从库存选商品，记一笔赊账卖出。"
  },
  "products-search": {
    "title": "搜索商品",
    "body": "可以按**商品名**或**类别**搜索。两个标签都能用。"
  },
  "products-grid": {
    "title": "我的库存",
    "body": "每张卡片显示**售价**和**剩余数量**。库存降到提醒线时，数量会标成**红色**，上面也会出现提示。**铅笔**用来修改商品；**垃圾桶**会把商品从库存移除，但以前的销售记录会保留。",
    "tip": "库存不多的商品也会显示在通知铃铛和经营概览里。"
  },
  "products-add": {
    "title": "添加商品",
    "body": "填写**名称**、**类别**、**售价**、**计量单位**（件、磅、公斤等）、**库存数量**，以及希望在多少时提醒。也可以粘贴**图片链接**。"
  },
  "products-sale": {
    "title": "从库存记赊账销售",
    "body": "选好**客户**，用“**+**”和“**−**”加减商品，总额会按售价自动算出。确认后，系统会记下客户的欠款并扣减库存。如果库存不够或超过额度，**整笔交易都不会保存**。"
  },
  "reports-filters": {
    "title": "选择要看的范围",
    "body": "选一个预设的时段，或者自己设定日期。也可以按**客户**或**状态**筛选。一选好，报表就会更新。"
  },
  "reports-cards": {
    "title": "重点数字",
    "body": "“**目前待收欠款**”与经营概览的数字相同，并分成已逾期和未逾期两部分。旁边是你选的这段时间里的**收款**、**赊账**和**新增客户**。"
  },
  "reports-chart": {
    "title": "一段时间的赊账和收款",
    "body": "柱状图按周对比你登记的**赊账**、收到的**收款**和**逾期**金额；时间范围长的时候，按月显示。"
  },
  "reports-status": {
    "title": "赊账状态",
    "body": "显示这段时间登记的赊账里，有多少已**付清**、多少还在**待收款**，多少已经**逾期**。"
  },
  "reports-table": {
    "title": "全部交易",
    "body": "分页列出这段时间的所有赊账和收款。**收款**显示为负数，表示它会减少欠款。"
  },
  "reports-export": {
    "title": "导出报表",
    "body": "把你现在看到的内容下载成 **Excel** 或 **PDF**，方便留档，或者交给会计。"
  },
  "profile-info": {
    "title": "店铺信息",
    "body": "在这里查看和修改你的**姓名**、**店铺名**、**电话**、**RUC** 和**地址**。店铺名会出现在你发给客户的提醒里，请保持准确。"
  },
  "profile-rules": {
    "title": "赊账规则",
    "body": "设置**默认赊账额度**、**付款期限**，以及是否开启**超额赊账拦截**。这些规则适用于没有自己额度的客户。"
  },
  "profile-account": {
    "title": "账号和通知",
    "body": "可以开启或关闭**通知铃铛**，重新看这个教程。在共用的设备上使用完 FIA'O，记得**退出登录**。"
  },
  "contact-faq": {
    "title": "常见问题",
    "body": "这里整理了 FIA'O 的常见问题，也会说明目前还没有的功能。"
  },
  "contact-form": {
    "title": "联系我们",
    "body": "在这里写下你的问题或建议。**姓名**和**电子邮箱**会自动填好，我们会通过邮件回复你。"
  },
  "done": {
    "title": "现在可以开始用了！",
    "body": "建议按这个简单的流程来用：\n\n**1.** 添加客户。\n\n**2.** 每次发生赊账或收款，马上记下来。\n\n**3.** 每天看一下经营概览，知道今天该找谁收款。",
    "tip": "点击顶部的“？”，可以随时再看一遍这个教程。",
    "nativeTip": "随时可以从“更多”里再看一遍这个教程。"
  }
};
const STEPS_ZH_HANT_TW = {
  "welcome": {
    "title": "歡迎使用 FIA'O！👋",
    "body": "先認識最基本的操作：**新增客戶**、**記一筆賒帳**和**登記一筆收款**。大約兩分鐘，想跳過也可以。",
    "tip": "點頂端的「？」，就能隨時重看這個教學，或查看目前頁面的詳細說明。",
    "nativeTip": "點右下角的「更多」，就能重看這個教學，或查看目前頁面的詳細說明。"
  },
  "nav-links": {
    "title": "導覽列",
    "body": "從這裡可以進入主要功能：**首頁**（營運總覽）、**賒帳**、**商品**、**客戶**、**報表**和**聯絡我們**。黃色標籤是目前頁面。",
    "mobileBody": "打開這個選單，可以前往**首頁**、**賒帳**、**商品**、**客戶**、**報表**、**聯絡我們**和**個人資料**。黃色選項是目前頁面。",
    "nativeBody": "底部導覽列可以切換**首頁**、**賒帳**、**客戶**和**商品**。「**更多**」裡有報表、聯絡我們、個人資料和設定。黃色是目前頁面。"
  },
  "bell": {
    "title": "通知",
    "body": "鈴鐺會提醒你**逾期的帳款**和**庫存不多的商品**。數字是需要處理的事項數量。點一下鈴鐺，就能看到清單，並直接前往對應的地方。",
    "tip": "提醒可以在「個人資料」裡關閉。"
  },
  "dash-stats": {
    "title": "你的數字一覽",
    "body": "**待收欠款**是客戶還沒付清的總額，旁邊的進度條顯示其中有多少已經逾期。**今日收款**是今天收到的錢，**有欠款的客戶**是還欠著錢的人數。",
    "tip": "每次登記賒帳或收款後，數字都會更新。"
  },
  "dash-collect": {
    "title": "該找誰收款",
    "body": "這裡列出還欠著錢的客戶：先是**已逾期**的，然後是今天到期和之後幾天到期的。點一下客戶的名字，就能登記收款。"
  },
  "dash-activity": {
    "title": "最近紀錄",
    "body": "顯示你最近登記的賒帳和收款，從新到舊排列，方便你看到最近發生了什麼事。"
  },
  "dash-quick": {
    "title": "常用操作",
    "body": "「**登記賒帳**」和「**登記收款**」會直接帶你到帳本：選客戶、輸入金額，儲存即可。"
  },
  "clients-new": {
    "title": "新增客戶",
    "body": "從這裡開始。只需要填**姓名**；如果加上**電話**，就能用 WhatsApp 傳送提醒。也可以設定客戶自己的**賒帳額度**，留空就用店鋪的預設額度。"
  },
  "clients-search": {
    "title": "快速找到人",
    "body": "可以依**姓名**或**電話**搜尋。邊輸入，清單邊更新。"
  },
  "clients-filters": {
    "title": "依欠款狀態篩選",
    "body": "「**全部**」顯示所有客戶。「**無欠款**」是目前沒欠錢的；「**待收款**」是還欠著錢但還沒逾期的；「**已逾期**」是付款日期已經過了的。"
  },
  "clients-table": {
    "title": "所有客戶一目瞭然",
    "body": "每張卡片顯示客戶欠了多少，以及有沒有逾期。點卡片可以打開**帳目**；點**鉛筆**可以修改資料或封存。",
    "tip": "還欠著錢的客戶不能封存。請先登記收款。",
    "fallback": {
      "body": "新增客戶後，你就能看到每個人欠多少、有沒有逾期。點卡片打開**帳目**，點**鉛筆**修改資料。",
      "title": "你的客戶會顯示在這裡"
    }
  },
  "clients-reminder": {
    "title": "付款提醒",
    "body": "客戶還欠著錢時，FIA'O 會準備一則 **WhatsApp 訊息**，寫著客戶的名字、欠款金額和你的店名。檢查一下內容，點按鈕打開 WhatsApp，然後由你傳送。",
    "missingBody": "打開一位還欠錢的客戶的帳目，點「**用 WhatsApp 提醒**」。訊息會自動寫好客戶名字和金額，你檢查後再傳送。"
  },
  "clients-collections": {
    "title": "友善收款提醒",
    "body": "這裡優先顯示**已逾期**的客戶，然後是快到期的。點一下客戶，就能準備付款提醒。"
  },
  "credit-customer": {
    "title": "這筆帳是誰的？",
    "body": "先選客戶，欠得多的會排在前面。也可以依姓名或電話**搜尋**。選好後，你會看到他的**欠款**、**帳目紀錄**，以及登記**賒帳**和**收款**的表格。",
    "fallback": {
      "body": "這個頁面是依客戶來操作的。點「**新增客戶**」新增第一位，之後就能看他的欠款和紀錄，並登記賒帳和收款。",
      "title": "先新增第一位客戶"
    }
  },
  "credit-card": {
    "title": "欠款和賒帳額度",
    "body": "這裡顯示客戶**現在欠多少**，以及離賒帳額度上限還**剩多少可用額度**。如果有逾期的部分，紅色提示會顯示逾期金額。你也可以在這裡準備 WhatsApp 提醒，或修改客戶資料。"
  },
  "credit-block": {
    "title": "超額賒帳攔截",
    "body": "開啟後，如果新賒帳會讓客戶超過額度，FIA'O 會**拒絕登記**。這個設定和「個人資料」裡的是同一個。",
    "tip": "這條規則不只是畫面上的提示，資料庫裡也會執行。"
  },
  "credit-history": {
    "title": "帳目紀錄",
    "body": "這裡是所有賒帳和收款，從新到舊排列。**收款會先抵扣最早的賒帳**。每筆賒帳都標明是**已結清**、**待收款**還是**已逾期**，以及到期日。",
    "tip": "已登記的紀錄不能直接修改或刪除。如果記錯了，請打開帳目紀錄下方的「**記錯了嗎？**」，不同情況有不同的處理辦法。"
  },
  "credit-fix": {
    "title": "如果記錯了",
    "body": "**少記了：** 補記漏掉的部分。\n\n**收款記多了：** 按差額新增一筆賒帳，並使用原欠款的到期日。\n\n**賒帳記多了、重複登記或記到了其他客戶名下：** 請先打開此清單再操作，因為用收款抵銷會改變你的報表。",
  },
  "credit-new": {
    "title": "登記賒帳",
    "body": "輸入**金額**，需要的話寫下客戶**買了什麼**。儲存前，會顯示登記後他**將欠多少**。想用預設的付款期限，就把到期日留空。",
    "tip": "也可以在「**商品**」頁面直接從庫存登記賒帳銷售。"
  },
  "credit-payment": {
    "title": "登記收款",
    "body": "選「**部分收款**」就能輸入任意金額；選「**全額收款**」就一次結清。收款金額不能超過客戶現在欠的錢。"
  },
  "products-tabs": {
    "title": "兩個分頁",
    "body": "在「**庫存**」裡管理商品。在「**登記賒帳銷售**」裡，可以直接從庫存選商品，記一筆賒帳賣出。"
  },
  "products-search": {
    "title": "搜尋商品",
    "body": "可以依**商品名**或**類別**搜尋。兩個分頁都能用。"
  },
  "products-grid": {
    "title": "我的庫存",
    "body": "每張卡片顯示**售價**和**剩餘數量**。庫存降到提醒線時，數量會標成**紅色**，上面也會出現提示。**鉛筆**用來修改商品；**垃圾桶**會把商品從庫存移除，但以前的銷售紀錄會保留。",
    "tip": "庫存不多的商品也會顯示在通知鈴鐺和營運總覽裡。"
  },
  "products-add": {
    "title": "新增商品",
    "body": "填寫**名稱**、**類別**、**售價**、**計量單位**（件、磅、公斤等）、**庫存數量**，以及希望在多少時提醒。也可以貼上**圖片連結**。"
  },
  "products-sale": {
    "title": "從庫存記賒帳銷售",
    "body": "選好**客戶**，用「**+**」和「**−**」加減商品，總額會依售價自動算出。確認後，系統會記下客戶的欠款並扣減庫存。如果庫存不夠或超過額度，**整筆交易都不會儲存**。"
  },
  "reports-filters": {
    "title": "選擇要看的範圍",
    "body": "選一個預設的期間，或自己設定日期。也可以依**客戶**或**狀態**篩選。一選好，報表就會更新。"
  },
  "reports-cards": {
    "title": "重點數字",
    "body": "「**目前待收欠款**」與營運總覽的數字相同，並分成已逾期和未逾期兩部分。旁邊是你選的這段期間的**收款**、**賒帳**和**新增客戶**。"
  },
  "reports-chart": {
    "title": "一段時間的賒帳和收款",
    "body": "長條圖依週對比你登記的**賒帳**、收到的**收款**和**逾期**金額；期間較長時，則依月顯示。"
  },
  "reports-status": {
    "title": "賒帳狀態",
    "body": "顯示這段期間登記的賒帳裡，有多少已**結清**、多少還在**待收款**，多少已經**逾期**。"
  },
  "reports-table": {
    "title": "全部交易",
    "body": "分頁列出這段期間的所有賒帳和收款。**收款**顯示為負數，表示它會減少欠款。"
  },
  "reports-export": {
    "title": "匯出報表",
    "body": "把你現在看到的內容下載成 **Excel** 或 **PDF**，方便留存，或交給會計。"
  },
  "profile-info": {
    "title": "店鋪資訊",
    "body": "在這裡查看和修改你的**姓名**、**店鋪名稱**、**電話**、**RUC** 和**地址**。店鋪名稱會出現在你傳給客戶的提醒裡，請保持正確。"
  },
  "profile-rules": {
    "title": "賒帳規則",
    "body": "設定**預設賒帳額度**、**付款期限**，以及是否開啟**超額賒帳攔截**。這些規則適用於沒有自己額度的客戶。"
  },
  "profile-account": {
    "title": "帳號和通知",
    "body": "可以開啟或關閉**通知鈴鐺**，重看這個教學。在共用的裝置上使用完 FIA'O，記得**登出**。"
  },
  "contact-faq": {
    "title": "常見問題",
    "body": "這裡整理了 FIA'O 的常見問題，也會說明目前還沒有的功能。"
  },
  "contact-form": {
    "title": "聯絡我們",
    "body": "在這裡寫下你的問題或建議。**姓名**和**電子郵件**會自動填好，我們會透過郵件回覆你。"
  },
  "done": {
    "title": "現在可以開始用了！",
    "body": "建議依照這個簡單的流程來用：\n\n**1.** 新增客戶。\n\n**2.** 每次發生賒帳或收款，馬上記下來。\n\n**3.** 每天看一下營運總覽，知道今天該找誰收款。",
    "tip": "點頂端的「？」，就能隨時再看一遍這個教學。",
    "nativeTip": "隨時可以從「更多」裡再看一遍這個教學。"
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
