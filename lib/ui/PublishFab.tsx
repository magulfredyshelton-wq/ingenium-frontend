"use client";

import {
  IconBriefcase,
  IconBulb,
  IconPencil,
  IconPlus,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Option = {
  type: "GENERAL" | "PROJECT" | "JOB";
  label: string;
  hint: string;
  icon: React.ReactNode;
  color: string;
};

const ALL: Record<Option["type"], Option> = {
  GENERAL: {
    type: "GENERAL",
    label: "Publicação",
    hint: "Partilha uma ideia ou novidade",
    icon: <IconPencil size={20} />,
    color: "bg-primary",
  },
  PROJECT: {
    type: "PROJECT",
    label: "Projeto",
    hint: "Mostra o que construíste",
    icon: <IconBulb size={20} />,
    color: "bg-amber-500",
  },
  JOB: {
    type: "JOB",
    label: "Vaga",
    hint: "Estágio ou emprego",
    icon: <IconBriefcase size={20} />,
    color: "bg-emerald-500",
  },
};

/**
 * Botão "Publicar" que se abre em leque:
 * ao tocar, saem do botão principal os tipos de publicação (um a um, com mola),
 * o "+" roda para "×" e o fundo escurece. Tocar num tipo abre /publish?type=...
 *
 *  - variant "bar":  barra de baixo no telemóvel (os botões sobem)
 *  - variant "rail": barra lateral no computador (os botões saem para a direita)
 */
export default function PublishFab({ variant }: { variant: "bar" | "rail" }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [company, setCompany] = useState(false);

  useEffect(() => {
    try {
      setCompany(localStorage.getItem("type") === "COMPANY");
    } catch {
      setCompany(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const options = (company ? ["JOB", "PROJECT"] : ["GENERAL", "PROJECT"]).map(
    (t) => ALL[t as Option["type"]],
  );

  function choose(type: Option["type"]) {
    setOpen(false);
    router.push(`/publish?type=${type}`);
  }

  const up = variant === "bar";

  return (
    <>
      {/* fundo escurecido: tocar fora fecha */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-navy/40 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <div className={`relative z-50 ${up ? "flex flex-1 justify-center" : ""}`}>
        {/* opções em leque */}
        <div
          role="menu"
          aria-hidden={!open}
          className={`absolute flex gap-3 ${
            up
              ? "bottom-full left-1/2 mb-4 -translate-x-1/2 flex-col-reverse items-center"
              : "left-full top-0 ml-4 flex-col items-start"
          } ${open ? "" : "pointer-events-none"}`}
        >
          {options.map((o, i) => (
            <button
              key={o.type}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              onClick={() => choose(o.type)}
              className="flex items-center gap-3 whitespace-nowrap rounded-full bg-white py-1.5 pl-1.5 pr-4 text-left shadow-lg ring-1 ring-black/5 hover:ring-primary/40"
              style={{
                opacity: open ? 1 : 0,
                transform: open
                  ? "translate(0,0) scale(1)"
                  : up
                    ? `translateY(${(i + 1) * 56}px) scale(.4)`
                    : `translateX(-${(i + 1) * 24}px) scale(.4)`,
                transition: `transform .38s cubic-bezier(.34,1.56,.64,1) ${
                  open ? i * 60 : (options.length - 1 - i) * 40
                }ms, opacity .25s ease ${open ? i * 60 : 0}ms`,
              }}
            >
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-full text-white ${o.color}`}
              >
                {o.icon}
              </span>
              <span>
                <span className="block text-sm font-semibold text-navy">{o.label}</span>
                <span className="block text-[11px] text-navy/55">{o.hint}</span>
              </span>
            </button>
          ))}
        </div>

        {/* botão principal */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Fechar" : "Publicar"}
          aria-expanded={open}
          aria-haspopup="menu"
          className={
            up
              ? "-mt-6 grid size-14 place-items-center rounded-full border-4 border-white bg-primary text-white shadow-lg active:scale-95"
              : "mb-3 grid size-12 place-items-center rounded-full border-b-4 border-primary-dark bg-primary text-white shadow active:translate-y-0.5 active:border-b-2"
          }
        >
          <span
            className="inline-flex"
            style={{
              transform: `rotate(${open ? 135 : 0}deg)`,
              transition: "transform .3s cubic-bezier(.34,1.56,.64,1)",
            }}
          >
            <IconPlus size={26} />
          </span>
        </button>
      </div>
    </>
  );
}