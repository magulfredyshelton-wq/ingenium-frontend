"use client";

import { useState } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { IconEye, IconEyeOff } from "@tabler/icons-react";

type PropsFieldText = {
  label: string;
  icon: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>;

export function Field({ label, icon, type, ...props }: PropsFieldText) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {label}
      </span>
      <span className="flex h-11 items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 text-slate-400 transition focus-within:border-primary focus-within:text-primary focus-within:ring-4 focus-within:ring-primary/15">
        {icon}
        <input
          {...props}
          type={isPassword && visible ? "text" : type}
          className="flex-1 bg-transparent text-sm text-navy outline-none placeholder:text-slate-400"
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? "Esconder senha" : "Mostrar senha"}
            className="text-slate-400 hover:text-primary"
          >
            {visible ? <IconEyeOff size={20} /> : <IconEye size={20} />}
          </button>
        )}
      </span>
    </label>
  );
}