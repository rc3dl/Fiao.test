// Interruptor de encendido y apagado, con zona de toque de 44 px.
/** @param {{ checked: boolean, onChange: (value: boolean) => void, label: string, disabled?: boolean }} props */
export default function Switch({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="-my-2.5 flex h-11 w-11 flex-shrink-0 items-center rounded-full disabled:opacity-60"
    >
      <span
        aria-hidden="true"
        className="relative block h-6 w-11 rounded-full transition-colors"
        style={{ backgroundColor: checked ? "#B91C1C" : "var(--switch-off)" }}
      >
        <span
          className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
          style={{ transform: checked ? "translateX(20px)" : "none" }}
        />
      </span>
    </button>
  );
}
