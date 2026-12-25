import { useState } from "react";
import { createPortal } from "react-dom";
import { Plus } from "lucide-react";
import ClientModal from "@/components/clients/ClientModal";
import { useLanguage } from "@/contexts/LanguageContext";

// Botón para crear un cliente sin salir de la pantalla. Lo buscado ya va escrito, pero siempre se confirma en la ventana:
// así un error al teclear no crea a nadie. onPick recibe el id del cliente creado, o del que ya existía.
/** @param {{ clients: any[], search?: string, onPick: (id: string) => void, className?: string, style?: object }} props */
export default function NewClient({ clients, search = "", onPick, className = "", style }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const text = search.trim();
  const isPhone = /^[+\d\s()-]+$/.test(text);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`inline-flex min-h-12 min-w-0 items-center gap-2 rounded-full px-5 text-left text-sm font-bold ${className}`} style={style}>
        <Plus className="h-4 w-4 flex-shrink-0" strokeWidth={3} aria-hidden="true" />
        <span className="min-w-0 [overflow-wrap:anywhere]">{text && !isPhone ? t("Create {name}", { name: text }) : t("New client")}</span>
      </button>
      {open && createPortal(
        <ClientModal client={null} clients={clients} draft={isPhone ? { phone: text } : { name: text }} onPick={onPick} openNew onClose={() => setOpen(false)} />,
        document.body
      )}
    </>
  );
}
