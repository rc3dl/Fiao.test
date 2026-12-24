import { initials } from "@/lib/credit";

// Círculo rojo con las iniciales del cliente. El nombre siempre está escrito al lado.
export default function Avatar({ name, className = "w-9 h-9 text-xs" }) {
  return (
    <span aria-hidden="true" className={`rounded-full flex items-center justify-center font-bold text-white flex-shrink-0 ${className}`} style={{ backgroundColor: "#B91C1C" }}>
      {initials(name)}
    </span>
  );
}
