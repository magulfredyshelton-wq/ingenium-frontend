"use client";

import { useEffect, useRef } from "react";

export type SheetAction = {
  label: string;
  icon?: React.ReactNode;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};

/**
 * Menu de opções: folha de baixo no telemóvel, caixa centrada no computador.
 * Usa <dialog>, por isso o Esc e o clique fora fecham, e as animações vêm do globals.css.
 */
export default function ActionSheet({
  title,
  actions,
  onClose,
}: {
  title?: string;
  actions: SheetAction[];
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // clique no fundo (fora da caixa) fecha
        if (e.target === e.currentTarget) ref.current?.close();
      }}
      className="sheet mb-0 w-full max-w-none rounded-t-3xl bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-navy shadow-xl backdrop:bg-black/40 md:m-auto md:max-w-sm md:rounded-2xl"
    >
      <div className="mx-auto mb-1 mt-1 h-1 w-10 rounded-full bg-navy/15 md:hidden" />
      {title && (
        <p className="px-4 pb-2 pt-2 text-center text-sm font-semibold text-navy/70">
          {title}
        </p>
      )}
      <ul className="stagger">
        {actions.map((a) => (
          <li key={a.label}>
            <button
              type="button"
              disabled={a.disabled}
              onClick={() => {
                ref.current?.close();
                a.onSelect();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium hover:bg-surface disabled:opacity-40 ${
                a.danger ? "text-red-600" : "text-navy"
              }`}
            >
              {a.icon}
              {a.label}
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="mt-1 w-full rounded-xl bg-surface px-4 py-3 text-sm font-semibold text-navy/70"
          >
            Cancelar
          </button>
        </li>
      </ul>
    </dialog>
  );
}