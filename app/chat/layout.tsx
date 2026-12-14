"use client";

import { useParams } from "next/navigation";
import ConversationList from "@/lib/chat/ConversationList";
import { useChat } from "@/lib/chat/chatProvider";

/**
 * O ChatProvider agora está no AppFrame (para as chamadas tocarem em qualquer página).
 * Aqui só esperamos que a sessão esteja carregada antes de mostrar as conversas.
 */
export default function ChatLayout({ children }: { children: React.ReactNode }) {
  const { userId } = useParams<{ userId?: string }>();
  const { myId } = useChat();

  if (!myId) return null;

  return (
    <div
      className={`grid grid-rows-[minmax(0,1fr)] bg-surface md:h-svh md:grid-cols-[22rem_1fr] ${
        userId ? "h-svh" : "h-[calc(100svh-4rem)]"
      }`}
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