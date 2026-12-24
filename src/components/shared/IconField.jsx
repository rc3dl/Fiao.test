import { useId } from "react";

// Campo con icono de Perfil y de la configuración inicial.
/** @param {{ icon: React.ElementType; label: string; name: string; value: string | number; onChange: (event: React.ChangeEvent<HTMLInputElement>) => void; hint?: string; [prop: string]: any }} props */
export default function IconField({ icon: Icon, label, name, value, onChange, hint = "", ...input }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="fiao-field flex items-center gap-2.5 rounded-lg px-3" style={{ backgroundColor: "var(--white)", border: "1px solid var(--field-border)" }}>
        <Icon className="w-4 h-4 flex-shrink-0" style={{ color: "var(--text-faint)" }} aria-hidden="true" />
        <input id={id} name={name} value={value} onChange={onChange} aria-describedby={hint ? `${id}-hint` : undefined}
          className="min-w-0 w-full flex-1 min-h-11 bg-transparent outline-none text-base sm:text-sm" style={{ color: "var(--text)" }} {...input} />
      </div>
      {hint && <p id={`${id}-hint`} className="field-hint">{hint}</p>}
    </div>
  );
}
