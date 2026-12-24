import { withBase } from "@/lib/withBase";

// Logo sin fondo, para poner sobre la tapa roja o sobre un color oscuro (sus letras son blancas).
/** @param {{ className?: string }} props */
export default function Logo({ className = "h-7" }) {
  return <img src={withBase("/fiao-logo.svg")} alt="FIA'O" width="106" height="28" draggable={false} className={`w-auto select-none ${className}`} />;
}
