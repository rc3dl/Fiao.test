// Recordatorio diario en Android (notificación local). Se calcula con los mismos avisos de la campana.
// Cada vez que se abre la app se reprograma con los datos más recientes; si ya no hay nada pendiente, se cancela.
import { LocalNotifications } from "@capacitor/local-notifications";

const REMINDER_ID = 4101;
const CHANNEL = "fiao-alerts";
const HOUR = 9; // se muestra a las 9:00

const TEXTS = {
  es: {
    title: "FIA'O: hay cosas por revisar",
    channel: "Avisos de cuentas y productos",
    overdue: (n) => `${n} ${n === 1 ? "cuenta vencida" : "cuentas vencidas"}`,
    stock: (n) => `${n} ${n === 1 ? "producto por reponer" : "productos por reponer"}`,
  },
  en: {
    title: "FIA'O: things to review",
    channel: "Account and product alerts",
    overdue: (n) => `${n} overdue ${n === 1 ? "account" : "accounts"}`,
    stock: (n) => `${n} ${n === 1 ? "product" : "products"} to restock`,
  },
  "zh-Hans": {
    title: "FIA'O：有事项需要处理",
    channel: "账款与商品提醒",
    overdue: (n) => n + " 位客户的欠款已逾期",
    stock: (n) => n + " 项商品需要补货",
  },
  "zh-Hant-TW": {
    title: "FIA'O：有事項需要處理",
    channel: "帳款與商品提醒",
    overdue: (n) => n + " 位客戶的欠款已逾期",
    stock: (n) => n + " 項商品需要補貨",
  },
};

function nextRun() {
  const d = new Date();
  d.setHours(HOUR, 0, 0, 0);
  if (d <= new Date()) d.setDate(d.getDate() + 1);
  return d;
}

export async function cancelReminder() {
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch {
    /* nada que cancelar */
  }
}

// Al tocar el aviso se abre la lista donde está lo pendiente.
export function onReminderTap(open) {
  return LocalNotifications.addListener("localNotificationActionPerformed", ({ notification }) => {
    if (notification.id === REMINDER_ID) open(notification.extra?.to === "products" ? "/products" : "/clients");
  });
}

export const canAskReminder = async () => (await LocalNotifications.checkPermissions()).display.startsWith("prompt");
export const askReminder = async () => (await LocalNotifications.requestPermissions()).display === "granted";

export async function syncReminder({ overdue, stock, language }) {
  try {
    if (!overdue && !stock) return await cancelReminder();

    // El permiso no se pide aquí, al abrir la app, sino en la campana (ReminderOffer.jsx), donde se entiende para qué es.
    const permission = await LocalNotifications.checkPermissions();
    if (permission.display !== "granted") return undefined;

    const tx = TEXTS[language] || TEXTS.en;
    await LocalNotifications.createChannel({ id: CHANNEL, name: tx.channel, importance: 4, visibility: 1 });
    await cancelReminder();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: REMINDER_ID,
          title: tx.title,
          body: [overdue && tx.overdue(overdue), stock && tx.stock(stock)].filter(Boolean).join(" · "),
          channelId: CHANNEL,
          isExactNotification: false, // no hace falta que suene en punto: así no hace falta el permiso especial de alarmas
          extra: { to: overdue ? "clients" : "products" },
          schedule: { at: nextRun(), allowWhileIdle: true },
        },
      ],
    });
  } catch {
    /* sin permiso o sin el plugin sincronizado: no se hace nada */
  }
  return undefined;
}
