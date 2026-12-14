import { IconCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";

type PillProps = {
  label: string;
  icon: ReactNode;
  selected?: boolean;
  onClick: () => void;
};

export function Pill({ label, icon, selected = false, onClick }: PillProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm transition md:px-5 md:py-2.5 md:text-base ${
        selected
          ? "border-primary bg-primary/10 font-semibold text-navy shadow-sm"
          : "border-gray-300 text-navy hover:bg-surface"
      }`}
    >
      {selected ? <IconCheck size={18} className="text-primary" /> : icon}
      {label}
    </button>
  );
}