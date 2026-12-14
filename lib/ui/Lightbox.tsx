"use client";

import { IconChevronLeft, IconChevronRight, IconX } from "@tabler/icons-react";
import { useCallback, useEffect, useRef, useState } from "react";

export type LightboxAuthor = {
  name: string;
  avatarUrl?: string | null;
  /** texto pequeno ao lado do nome, ex. "há 2 h" */
  subtitle?: string;
};

/**
 * Visualizador de imagens em ecrã inteiro, estilo Stories:
 *  - a foto ocupa o ecrã de ponta a ponta (fundo = a própria foto desfocada);
 *  - barras de progresso em cima (uma por foto) + autor + fechar;
 *  - tocar à esquerda/direita, deslizar ou setas do teclado para mudar de foto;
 *  - deslizar para baixo ou Esc fecha;
 *  - legenda por cima da foto (toca para ver toda) e espaço para ações (gostar, comentar, partilhar).
 *
 * Compatível com o uso antigo: <Lightbox src={url} onClose={...} />
 */
export default function Lightbox({
  src,
  images,
  startIndex = 0,
  author,
  caption,
  captionAt,
  footer,
  onClose,
}: {
  src?: string;
  images?: string[];
  startIndex?: number;
  author?: LightboxAuthor;
  caption?: string | null;
  /** legenda diferente para cada foto (tem prioridade sobre "caption") */
  captionAt?: (index: number) => string | null | undefined;
  footer?: React.ReactNode;
  onClose: () => void;
}) {
  const list = images?.length ? images : src ? [src] : [];
  const [index, setIndex] = useState(
    Math.min(Math.max(startIndex, 0), Math.max(list.length - 1, 0)),
  );
  const [expanded, setExpanded] = useState(false);
  const [dragY, setDragY] = useState(0);
  const touch = useRef<{ x: number; y: number; t: number } | null>(null);

  const count = list.length;
  const current = list[index];

  const go = useCallback(
    (step: number) => setIndex((i) => Math.min(Math.max(i + step, 0), count - 1)),
    [count],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    // não deixa a página por trás fazer scroll
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, go]);

  // pré-carrega a foto seguinte
  const nextUrl = list[index + 1];
  useEffect(() => {
    if (nextUrl) new Image().src = nextUrl;
  }, [nextUrl]);

  function onTouchStart(e: React.TouchEvent) {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY, t: Date.now() };
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!touch.current) return;
    const dy = e.touches[0].clientY - touch.current.y;
    const dx = e.touches[0].clientX - touch.current.x;
    if (dy > 0 && Math.abs(dy) > Math.abs(dx)) setDragY(dy);
  }

  function onTouchEnd(e: React.TouchEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;

    if (dy > 110 && Math.abs(dy) > Math.abs(dx)) {
      onClose();
      return;
    }
    setDragY(0);
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
  }

  /** toque rápido: terço esquerdo volta, o resto avança */
  function onTapZone(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    if (x < rect.width / 3) go(-1);
    else if (count > 1) go(1);
  }

  if (!current) return null;

  const text = captionAt ? captionAt(index) : caption;
  const initial = author?.name?.[0]?.toUpperCase() ?? "";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Visualizador de imagens"
      className="lightbox fixed inset-0 z-[60] select-none overflow-hidden bg-black text-white"
      style={{
        opacity: dragY ? Math.max(0.4, 1 - dragY / 500) : 1,
      }}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* fundo: a própria foto, desfocada, para ocupar o ecrã todo */}
      <img
        key={`bg-${current}`}
        src={current}
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl"
      />

      {/* foto */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: dragY ? `translateY(${dragY}px) scale(${1 - dragY / 2000})` : undefined,
          transition: dragY ? "none" : "transform .25s ease",
        }}
        onClick={onTapZone}
      >
        <img
          key={current}
          src={current}
          alt=""
          draggable={false}
          className="max-h-full max-w-full object-contain"
          style={{ animation: "ing-pop .25s cubic-bezier(.2,.8,.2,1)" }}
        />
      </div>

      {/* topo: barras + autor + fechar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/60 to-transparent px-3 pb-8 pt-[max(0.5rem,env(safe-area-inset-top))]">
        {count > 1 && (
          <div className="flex gap-1" aria-label={`Foto ${index + 1} de ${count}`}>
            {list.map((url, i) => (
              <span key={url + i} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/35">
                <span
                  className="block h-full rounded-full bg-white"
                  style={{
                    width: i <= index ? "100%" : "0%",
                    transition: "width .3s ease",
                  }}
                />
              </span>
            ))}
          </div>
        )}

        <div className="pointer-events-auto mt-2 flex items-center gap-2">
          {author && (
            <>
              {author.avatarUrl ? (
                <img src={author.avatarUrl} alt="" className="size-9 rounded-full object-cover ring-2 ring-white/70" />
              ) : (
                <span className="grid size-9 place-items-center rounded-full bg-primary text-sm font-semibold ring-2 ring-white/70">
                  {initial}
                </span>
              )}
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{author.name}</span>
                {author.subtitle && (
                  <span className="block text-xs text-white/70">{author.subtitle}</span>
                )}
              </span>
            </>
          )}
          {!author && count > 1 && (
            <span className="text-sm font-medium">
              {index + 1} / {count}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="ml-auto grid size-10 place-items-center rounded-full hover:bg-white/15"
          >
            <IconX size={24} />
          </button>
        </div>
      </div>

      {/* setas (só no computador) */}
      {count > 1 && index > 0 && (
        <button
          type="button"
          onClick={() => go(-1)}
          aria-label="Foto anterior"
          className="absolute left-4 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:grid"
        >
          <IconChevronLeft size={26} />
        </button>
      )}
      {count > 1 && index < count - 1 && (
        <button
          type="button"
          onClick={() => go(1)}
          aria-label="Foto seguinte"
          className="absolute right-4 top-1/2 hidden size-11 -translate-y-1/2 place-items-center rounded-full bg-white/15 hover:bg-white/25 md:grid"
        >
          <IconChevronRight size={26} />
        </button>
      )}

      {/* baixo: legenda + ações */}
      {(text?.trim() || footer) && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/50 to-transparent px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-12">
          <div className="mx-auto max-w-2xl">
            {text?.trim() && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className={`block w-full text-left text-sm leading-relaxed ${
                  expanded ? "max-h-[40svh] overflow-y-auto" : "line-clamp-2"
                }`}
              >
                {text}
              </button>
            )}
            {footer && <div className="mt-3 flex items-center gap-6 text-white">{footer}</div>}
          </div>
        </div>
      )}
    </div>
  );
}