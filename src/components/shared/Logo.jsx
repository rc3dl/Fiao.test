import { withBase } from "@/lib/withBase";

// Logo sin fondo ni margen propio: queda alineado con el texto y no deja un recuadro en el tema oscuro.
export default function Logo({ className = "h-6" }) {
  return <img src={withBase("/fiao-logo.svg")} alt="FIA'O" draggable={false} className={`w-auto select-none ${className}`} />;
}
