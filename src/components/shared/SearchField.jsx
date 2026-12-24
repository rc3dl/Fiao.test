import { Search } from "lucide-react";
import { fieldStyle } from "@/components/shared/styles";

/** @param {{ value: string, onChange: (value: string) => void, label: string, className?: string }} props */
export default function SearchField({ value, onChange, label, className = "", ...props }) {
  return (
    <div className={`relative ${className}`} {...props}>
      <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: "var(--text-faint)" }} aria-hidden="true" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={label} autoComplete="off"
        className="w-full min-h-11 rounded-full pl-11 pr-4 text-base sm:text-sm border" style={fieldStyle} />
    </div>
  );
}
