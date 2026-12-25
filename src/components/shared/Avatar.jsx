import { initials } from "@/lib/credit";

// Círculo arena con las iniciales del cliente. El nombre siempre está escrito al lado, y el rojo queda para lo vencido.
export default function Avatar({ name, className = "w-9 h-9 text-xs" }) {
  return (
    <span aria-hidden="true" className={`rounded-full flex items-center justify-center font-bold flex-shrink-0 ${className}`} style={{ backgroundColor: "var(--avatar-bg)", color: "var(--text)" }}>
      {initials(name)}
    </span>
  );
}
