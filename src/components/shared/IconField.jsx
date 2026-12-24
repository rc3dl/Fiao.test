import { useId } from "react";

// Campo con icono de Perfil y de la configuración inicial.
/** @param {{ icon?: React.ElementType; label: string; name: string; value: string | number; onChange: (event: React.ChangeEvent<HTMLInputElement>) => void; hint?: string; [prop: string]: any }} props */
export default function IconField({ icon: Icon = undefined, label, name, value, onChange, hint = "", ...input }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="text-xs font-semibold mb-1.5 block" style={{ color: "var(--text-muted)" }}>{label}</label>
      <div className="fiao-field flex items-center gap-2 rounded-xl px-3" style={{ backgroundColor: "var(--white)", border: "1px solid var(--field-border)" }}>
        {Icon && <Icon className="w-4 h-4 flex-shrink-0" style={{ color: "var(--accent-text)" }} aria-hidden="true" />}
        <input id={id} name={name} value={value} onChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined}
          className="min-w-0 w-full flex-1 min-h-11 bg-transparent outline-none text-base sm:text-sm" style={{ color: "var(--text)" }} {...input} />
      </div>
      {hint && <p id={`${id}-hint`} className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>{hint}</p>}
    </div>
  );
}
