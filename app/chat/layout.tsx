"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ConversationList from "@/lib/chat/ConversationList";
import { useChat } from "@/lib/chat/chatProvider";

/**
 * Altura e posição da parte VISÍVEL do ecrã (sem o teclado).
 * No iPhone o teclado não encolhe a página: o Safari empurra a página para cima
 * e o cabeçalho (nome, chamadas) sumia. Aqui a conversa fica presa à área visível,
 * por isso o cabeçalho fica sempre no topo e a caixa de texto logo acima do teclado.
 */
function useVisibleViewport(enabled: boolean) {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!enabled || !vv) {
      setBox(null);
      return;
    }

    let frame = 0;
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setBox({ height: Math.round(vv.height), top: Math.round(vv.offsetTop) }),
      );
    };

    sync();
    vv.addEventListener("resize", sync);
    vv.addEventListener("scroll", sync);

    // a página por trás não deve deslizar enquanto a conversa está aberta
    const html = document.documentElement;
    const previous = html.style.overscrollBehavior;
    html.style.overscrollBehavior = "none";

    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener("resize", sync);
      vv.removeEventListener("scroll", sync);
      html.style.overscrollBehavior = previous;
    };
  }, [enabled]);

  return box;
}

/**
 * O ChatProvider agora está no AppFrame (para as chamadas tocarem em qualquer página).
 * Aqui só esperamos que a sessão esteja carregada antes de mostrar as conversas.
 */
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const { userId } = useParams<{ userId?: string }>();
  const { myId } = useChat();
  const box = useVisibleViewport(!!userId);

  if (!myId) return null;

  return (
    <div
      className={`grid grid-rows-[minmax(0,1fr)] bg-surface md:static md:h-svh md:!translate-y-0 md:grid-cols-[22rem_1fr] ${
        userId
          ? "fixed inset-x-0 top-0 z-20 h-[var(--chat-h,100svh)] translate-y-[var(--chat-top,0px)]"
          : "h-[calc(100svh-4rem)]"
      }`}
      style={
        box
          ? ({
              "--chat-h": `${box.height}px`,
              "--chat-top": `${box.top}px`,
            } as React.CSSProperties)
          : undefined
      }
    >
      <div className={`${userId ? "hidden" : "block"} min-h-0 md:block`}>
        <ConversationList />
      </div>

      <main className={`${userId ? "block" : "hidden"} h-full min-h-0 min-w-0 md:block`}>
        {children}
      </main>
    </div>
  );
}