import { useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, X } from "lucide-react";
import Avatar from "@/components/shared/Avatar";
import BrandRing from "@/components/shared/BrandRing";
import { cardStyle, innerCardStyle, muted, redButton, yellowButton } from "@/components/shared/styles";
import { useLanguage } from "@/contexts/LanguageContext";
import { money } from "@/lib/credit";
import { useDialog } from "@/lib/useDialog";
import { debtOf, debtorsOf, ITEMS, PARTIAL_CENTS, PRACTICE_STEPS, practiceReducer, START, totalOf } from "@/tour/practiceLogic";
import { getPracticeTexts } from "@/tour/practiceTexts";

const cents = (value) => money(value / 100);
const main = "min-h-12 w-full rounded-full px-5 text-[0.9375rem] font-bold disabled:opacity-50";

// Tutorial: se aprende anotando. Tres momentos con un cliente inventado; hacer cada uno pasa al siguiente.
// Solo usa estado de React: no lee ni guarda clientes, deudas ni cambios pendientes.
// data-tour-overlay hace que el botón «volver» de Android la cierre, igual que al recorrido de una página.
/** @param {{ onClose: () => void, onClients?: () => void }} props */
export default function Practice({ onClose, onClients }) {
  const { t, language } = useLanguage();
  const text = getPracticeTexts(language);
  const [state, act] = useReducer(practiceReducer, START);
  const [full, setFull] = useState(false);
  const box = useDialog({ onClose });
  const title = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const scroller = useRef(/** @type {HTMLDivElement | null} */ (null));
  const { step } = state;
  const index = PRACTICE_STEPS.indexOf(step);
  const moments = PRACTICE_STEPS.length - 1;

  // El título se lleva el foco en cada momento: el lector de pantalla lo anuncia y el teclado sigue desde ahí
  useEffect(() => {
    scroller.current?.scrollTo(0, 0);
    title.current?.focus({ preventScroll: true });
  }, [step]);

  const onPaper = step === "fiado" || step === "pago";

  return createPortal(
    <div ref={scroller} data-tour-overlay="" data-practice={step} className="fiao-practice">
      <span className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true"><BrandRing size={420} color="var(--page-ring)" className="-bottom-40 -right-40" /></span>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="fiao-practice-title" tabIndex={-1} className="relative mx-auto flex w-full max-w-lg flex-col outline-none">
        <div className="flex min-h-11 items-center gap-3 text-white">
          <span className="text-sm font-bold">{text.practice}</span>
          <span className="flex flex-1 gap-1.5" aria-hidden="true">
            {PRACTICE_STEPS.slice(0, moments).map((key, i) => (
              <span key={key} className="fiao-practice-bar"><span style={{ transform: `scaleX(${i < index ? 1 : 0})` }} /></span>
            ))}
          </span>
          {step === "listo" ? (
            <button type="button" onClick={onClose} aria-label={t("Close")} className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full"><X className="h-5 w-5" aria-hidden="true" /></button>
          ) : (
            <button type="button" onClick={onClose} className="-mr-3 min-h-11 rounded-full px-3 text-sm font-semibold">{text.skip}</button>
          )}
        </div>

        <div key={step} className="fiao-practice-in mt-4 text-white">
          <h2 ref={title} id="fiao-practice-title" tabIndex={-1} className="text-2xl font-bold leading-tight outline-none sm:text-3xl">
            {step !== "listo" && <span className="sr-only">{text.progress(index + 1, moments)}: </span>}
            {text[step].title}
          </h2>
          <p className="mt-1.5 text-pretty text-[0.9375rem]">{text[step].lead}</p>
        </div>

        {onPaper && (
          <>
            <Paper state={state} text={text} t={t} />
            <section key={`panel-${step}`} className="fiao-practice-in mt-4 rounded-[28px] p-5" style={cardStyle}>
              <p className="fiao-practice-says text-sm font-semibold" style={{ ...innerCardStyle, color: "var(--text)" }}>{text[step].says}</p>
              {step === "fiado" ? (
                <>
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {ITEMS.map((item) => (
                      <Option key={item.id} on={state.picked.includes(item.id)} onClick={() => act({ type: "toggle", id: item.id })} label={text.items[item.id]} amount={cents(item.cents)} />
                    ))}
                  </div>
                  <After t={t} value={totalOf(state.picked)} />
                  <button type="button" data-practice-main="" disabled={state.picked.length === 0} onClick={() => act({ type: "fiado" })} className={main} style={redButton}>{t("Register Credit")}</button>
                </>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Option on={!full} onClick={() => setFull(false)} label={text.part} amount={cents(PARTIAL_CENTS)} />
                    <Option on={full} onClick={() => setFull(true)} label={text.all} amount={cents(state.fiado)} />
                  </div>
                  <After t={t} value={full ? 0 : state.fiado - PARTIAL_CENTS} />
                  <button type="button" data-practice-main="" onClick={() => act({ type: "pago", full })} className={main} style={yellowButton}>{t("Register Payment")}</button>
                </>
              )}
            </section>
          </>
        )}

        {step === "cobrar" && (
          <section className="fiao-practice-page mt-5 rounded-[28px] p-5" style={cardStyle}>
            <ul className="space-y-2.5">
              {debtorsOf(state).map((d) => (
                <li key={d.id}>
                  <button type="button" data-debtor={d.id} onClick={() => act({ type: "cobrar", id: d.id })} className="fiao-link flex min-h-16 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left" style={innerCardStyle}>
                    <Avatar name={text.names[d.id]} className="h-10 w-10 text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.9375rem] font-semibold" style={{ color: "var(--text)" }}>{text.names[d.id]}</span>
                      <span className="block text-xs font-semibold" style={{ color: d.late ? "var(--bad-text)" : "var(--text-muted)" }}>{text.due[d.id]}</span>
                    </span>
                    <span className="fiao-num whitespace-nowrap font-bold" style={{ color: "var(--text)" }}>{cents(d.cents)}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p role="status" className="mt-3 min-h-10 text-sm" style={{ color: "var(--text)" }}>{state.missed ? text.notYet : ""}</p>
          </section>
        )}

        {step === "listo" && (
          <section className="fiao-practice-in fiao-stitch mt-5 rounded-[28px] px-6 py-7" style={cardStyle}>
            <h3 className="text-lg font-bold" style={{ color: "var(--text)" }}>{text.mistakeTitle}</h3>
            <p className="mt-1.5 text-pretty text-sm leading-relaxed" style={{ color: "var(--text)" }}>{text.mistake}</p>
            <p className="mt-3 text-base font-bold" style={{ color: "var(--text)" }}><span className="fiao-marker">{t("Did you write something wrong?")}</span></p>
            <button type="button" data-practice-main="" onClick={onClients ?? onClose} className={`${main} relative z-10 mt-6`} style={yellowButton}>{onClients ? text.goClients : text.close}</button>
          </section>
        )}

        <p className="mt-4 text-center text-xs font-medium text-white">{text.notSaved}</p>
      </div>
    </div>,
    document.body
  );
}

// La hoja del cliente: cuánto debe y lo que se va anotando, como en la pantalla de Fiados.
function Paper({ state, text, t }) {
  const debt = debtOf(state);
  return (
    <section className="fiao-stitch mt-5 rounded-[28px] px-6 py-5" style={cardStyle}>
      <div className="flex items-center gap-3">
        <Avatar name={text.names.customer} className="h-10 w-10 text-sm" />
        <p className="min-w-0 flex-1 text-base font-bold" style={{ color: "var(--text)" }}>{text.names.customer}</p>
        <span className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ backgroundColor: "var(--warn-bg)", color: "var(--warn-text)" }}>{text.sample}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-sm font-semibold" style={muted}>{t("Current Debt")}</p>
        <p className="fiao-num text-3xl font-extrabold tracking-tight" style={{ color: "var(--text)" }}>
          <span key={debt} className={debt > 0 ? "fiao-marker fiao-practice-in inline-block" : undefined}>{cents(debt)}</span>
        </p>
      </div>
      <ul className={`mt-2 min-h-12 ${state.fiado > 0 ? "fiao-margin" : ""}`}>
        {state.fiado > 0 && (
          <li className="fiao-entry-in flex items-center gap-3 py-3 text-sm">
            <span className="w-10 flex-shrink-0 pr-1 text-right text-xs font-semibold" style={muted}>{text.today}</span>
            <span className="min-w-0 flex-1 pl-1.5 font-semibold" style={{ color: "var(--text)" }}>{ITEMS.filter((i) => state.picked.includes(i.id)).map((i) => text.items[i.id]).join(text.comma)}</span>
            <span className="fiao-num whitespace-nowrap font-bold" style={{ color: "var(--text)" }}>{cents(state.fiado)}</span>
          </li>
        )}
      </ul>
    </section>
  );
}

function Option({ on, onClick, label, amount }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="relative flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 px-2 py-2 text-center"
      style={{ backgroundColor: on ? "var(--warn-bg)" : "var(--white)", borderColor: on ? "#F9D103" : "var(--border-cream)", color: "var(--text)" }}>
      <span className="text-sm font-bold">{label}</span>
      <span className="fiao-num text-xs font-semibold" style={{ color: on ? "var(--text)" : "var(--text-muted)" }}>{amount}</span>
      {on && <Check className="absolute right-1.5 top-1.5 h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" style={{ color: "var(--accent-text)" }} />}
    </button>
  );
}

// Cómo quedará la cuenta antes de guardar, igual que en el formulario de verdad
function After({ t, value }) {
  return <p className="fiao-num my-4 text-sm" style={muted}>{t("Will owe")} <b style={{ color: "var(--text)" }}>{cents(value)}</b></p>;
}
