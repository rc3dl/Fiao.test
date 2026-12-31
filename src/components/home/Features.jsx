import { FileSpreadsheet, FileText, MessageCircle } from "lucide-react";
import ProductImage from "@/components/products/ProductImage";
import { getDemoStoreName } from "@/components/home/landingTranslations.zh.js";
import StatusBadge from "@/components/shared/StatusBadge";
import { describeEntry, money, reminderText } from "@/lib/credit";
import { useLanguage } from "@/contexts/LanguageContext";

const INK = "#2D2926";

// Cada función se enseña con un trozo de la app, sobre una superficie distinta de la marca.
export default function Features({ demo }) {
  const { t, language } = useLanguage();
  const es = language === "es";
  const zhHans = language === "zh-Hans";
  const zhHant = language === "zh-Hant-TW";
  const chinese = zhHans || zhHant;
  const demoStore = getDemoStoreName(language);
  const shelf = chinese
    ? [{ name: zhHans ? "大米 5 磅" : "白米 5 磅", category: "Pantry", stock: 18 }, { name: zhHans ? "面包" : "麵包", category: "Bakery", stock: 2 }, { name: "牛奶", category: "Dairy", stock: 9 }]
    : es
      ? [{ name: "Arroz 5 lb", category: "Pantry", stock: 18 }, { name: "Pan", category: "Bakery", stock: 2 }, { name: "Leche", category: "Dairy", stock: 9 }]
      : [{ name: "Rice 5 lb", category: "Pantry", stock: 18 }, { name: "Bread", category: "Bakery", stock: 2 }, { name: "Milk", category: "Dairy", stock: 9 }];
  const weeks = [[62, 40], [48, 55], [80, 46], [58, 72]]; // alturas de ejemplo, en %

  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
      <Panel className="lg:col-span-7" style={{ backgroundColor: "#F9D103", color: INK }}
        title={t("Credit and payments")}
        text={t("Each payment covers the oldest debt first. The balance adds itself up.")}>
        <div className="rounded-2xl px-5 py-2" style={{ backgroundColor: "var(--white)", color: "var(--text)" }}>
          <ul className="fiao-ruled">
            {demo.page.slice(0, 3).map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-3 text-sm sm:text-base">
                <span className="min-w-0 flex-1 truncate font-medium">{describeEntry(e, t)}</span>
                {e.kind === "fiado" && <StatusBadge status={e.status} />}
                <span className="fiao-num whitespace-nowrap font-bold" style={{ color: e.kind === "pago" ? "var(--ok-text)" : "var(--text)" }}>{e.kind === "pago" ? "− " : ""}{money(e.amount)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>

      <Panel className="lg:col-span-5" style={{ backgroundColor: "#B91C1C", color: "#FFFFFF" }}
        title={t("WhatsApp reminders")}
        text={t("FIA'O writes the message. You review it and send it.")}>
        <div className="rounded-2xl rounded-br-md bg-white p-4 text-[0.9375rem] leading-relaxed" style={{ color: INK }}>
          {reminderText({ name: "Marisol", balance: demo.marisol.balance || 5.95, store: demoStore, language })}
        </div>
        <span className="ml-auto mt-3 flex w-fit items-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold" style={{ backgroundColor: INK, color: "#FFFFFF" }}>
          <MessageCircle className="h-4 w-4" /> {t("Open in WhatsApp")}
        </span>
      </Panel>

      <Panel className="lg:col-span-5" style={{ backgroundColor: "var(--surface)", color: "var(--text)", boxShadow: "inset 0 0 0 1.5px var(--border-cream)" }}
        title={t("Inventory")}
        text={t("Sell on credit and the stock goes down by itself.")}>
        <ul className="grid grid-cols-3 gap-2.5">
          {shelf.map(({ name, category, stock }) => {
            const low = stock < 5;
            return (
              <li key={name} className="min-w-0 rounded-2xl p-3 text-center" style={{ backgroundColor: "var(--white)", boxShadow: `inset 0 0 0 1.5px ${low ? "var(--accent-text)" : "var(--border-cream)"}` }}>
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl" style={{ backgroundColor: "var(--warn-bg)" }}><ProductImage product={{ category }} /></span>
                <span className="mt-2 block truncate text-sm font-semibold">{name}</span>
                <span className="fiao-num block text-xs font-semibold" style={{ color: low ? "var(--accent-text)" : "var(--text-muted)" }}>{chinese ? (low ? (zhHans ? `剩余 ${stock}` : `剩餘 ${stock}`) : `${zhHans ? "库存：" : "庫存："}${stock}`) : low ? (es ? `Quedan ${stock}` : `${stock} left`) : `${stock} ${es ? "unidades" : "units"}`}</span>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel className="lg:col-span-7" style={{ backgroundColor: INK, color: "#FFFFFF" }}
        title={t("Reports")}
        text={t("What you lent and what you collected, ready for Excel or PDF.")}>
        <div className="flex items-end gap-6">
          <div className="flex h-36 flex-1 items-end gap-3 border-b-2 border-white/25 sm:gap-6">
            {weeks.map(([lent, paid], i) => (
              <span key={i} className="flex h-full flex-1 items-end justify-center gap-1.5">
                <span className="w-full max-w-7 rounded-t-md" style={{ height: `${lent}%`, backgroundColor: "#F9D103" }} />
                <span className="w-full max-w-7 rounded-t-md bg-white/85" style={{ height: `${paid}%` }} />
              </span>
            ))}
          </div>
          <div className="space-y-2 text-sm font-semibold">
            <p className="flex items-center gap-2"><span className="h-3 w-3 rounded-sm bg-[#F9D103]" />{es ? "Fiado" : t("Credit")}</p>
            <p className="flex items-center gap-2 pb-2"><span className="h-3 w-3 rounded-sm bg-white/85" />{t("Collected")}</p>
            <p className="flex items-center gap-2 text-white/85"><FileSpreadsheet className="h-4 w-4" />Excel</p>
            <p className="flex items-center gap-2 text-white/85"><FileText className="h-4 w-4" />PDF</p>
          </div>
        </div>
      </Panel>
    </div>
  );
}

// El título y la frase bastan para entenderlo; la muestra es una ilustración.
function Panel({ title, text, children, className, style }) {
  return (
    <article className={`flex min-w-0 flex-col rounded-[28px] p-6 sm:p-8 ${className}`} style={style}>
      <h3 className="text-xl font-bold leading-snug sm:text-2xl">{title}</h3>
      <p className="mb-6 mt-1.5 max-w-md text-pretty text-[0.9375rem] leading-relaxed sm:text-base">{text}</p>
      <div aria-hidden="true" className="mt-auto">{children}</div>
    </article>
  );
}
