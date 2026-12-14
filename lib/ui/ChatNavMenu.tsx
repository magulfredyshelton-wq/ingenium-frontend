"use client";

import { IconMessageCircle, IconPhoneCall } from "@tabler/icons-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Botão "Conversas" da navegação com submenu:
 * ao tocar abre-se (com a mesma mola do botão Publicar) um pequeno menu com
 * "Conversas" e "Chamadas" (histórico de chamadas).
 *
 *  - variant "bar":  barra de baixo no telemóvel (o menu sobe)
 *  - variant "rail": barra lateral no computador (o menu sai para a direita)
 */
export default function ChatNavMenu({
  variant,
  badge = 0,
}: {
  variant: "bar" | "rail";
  badge?: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const active =
    pathname === "/chat" || pathname.startsWith("/chat/") || pathname === "/calls";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const options = [
    {
      href: "/chat",
      label: "Conversas",
      icon: <IconMessageCircle size={20} />,
      color: "bg-primary",
      count: badge,
    },
    {
      href: "/calls",
      label: "Chamadas",
      icon: <IconPhoneCall size={20} />,
      color: "bg-emerald-500",
      count: 0,
    },
  ];

  const up = variant === "bar";

  const badgeEl =
    badge > 0 ? (
      <span
        className={`absolute grid min-w-[16px] place-items-center rounded-full bg-red-500 px-1 text-[9px] font-bold leading-4 text-white ${
          up ? "left-1/2 top-0 ml-2" : "right-2 top-1"
        }`}
      >
        {badge > 99 ? "99+" : badge}
      </span>
    ) : null;

  return (
    <>
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-navy/30 transition-opacity duration-300 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <div className={`relative z-50 ${up ? "flex min-w-0 flex-1 justify-center" : ""}`}>
        <div
          role="menu"
          aria-hidden={!open}
          className={`absolute flex gap-2 ${
            up
              ? "bottom-full right-0 mb-3 flex-col-reverse items-end"
              : "left-full top-0 ml-3 flex-col items-start"
          } ${open ? "" : "pointer-events-none"}`}
        >
          {options.map((o, i) => (
            <button
              key={o.href}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              onClick={() => {
                setOpen(false);
                router.push(o.href);
              }}
              className="relative flex items-center gap-3 whitespace-nowrap rounded-full bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold text-navy shadow-lg ring-1 ring-black/5 hover:ring-primary/40"
              style={{
                opacity: open ? 1 : 0,
                transform: open
                  ? "none"
                  : up
                    ? `translateY(${(i + 1) * 44}px) scale(.4)`
                    : `translateX(-${(i + 1) * 20}px) scale(.4)`,
                transition: `transform .38s cubic-bezier(.34,1.56,.64,1) ${
                  open ? i * 60 : 0
                }ms, opacity .25s ease ${open ? i * 60 : 0}ms`,
              }}
            >
              <span className={`grid size-9 place-items-center rounded-full text-white ${o.color}`}>
                {o.icon}
              </span>
              {o.label}
              {o.count > 0 && (
                <span className="grid min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-[18px] text-white">
                  {o.count > 99 ? "99+" : o.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Conversas e chamadas"
          aria-expanded={open}
          aria-haspopup="menu"
          aria-current={active ? "page" : undefined}
          className={
            up
              ? `relative flex w-full min-w-0 flex-col items-center gap-0.5 text-[10px] font-medium ${
                  active || open ? "text-primary" : "text-navy/50"
                }`
              : `relative flex w-16 flex-col items-center gap-0.5 rounded-xl py-2 text-[10px] font-medium ${
                  active || open ? "bg-primary/10 text-primary" : "text-navy/60 hover:bg-surface"
                }`
          }
        >
          <span
            className="inline-flex"
            style={{
              transform: `${up && active ? "translateY(-2px)" : ""} ${open ? "scale(1.12)" : ""}`,
              transition: "transform .25s cubic-bezier(.34,1.56,.64,1)",
            }}
          >
            {open ? <IconPhoneCall size={22} /> : <IconMessageCircle size={22} />}
          </span>
          <span className="max-w-full truncate">Conversas</span>
          {badgeEl}
        </button>
      </div>
    </>
  );
}