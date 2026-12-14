"use client";

import {
  IconBell,
  IconHeart,
  IconMessageCircle,
  IconUserPlus,
  IconX,
} from "@tabler/icons-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { markRead, notificationHref } from "./api";
import { useNotifications } from "./NotificationsProvider";

export default function NotificationToast() {
  const { latest, pushTick, dismissLatest, refreshUnread } = useNotifications();
  const pathname = usePathname();
  const router = useRouter();

  // dentro de Mensagens o aviso é o ponto na conversa; na página de avisos a lista já se actualiza
  const hidden =
    !latest ||
    latest.read ||
    pathname.startsWith("/notifications") ||
    (latest.type === "MESSAGE" && pathname.startsWith("/chat"));

  useEffect(() => {
    if (hidden) return;
    const t = setTimeout(dismissLatest, 5000);
    return () => clearTimeout(t);
  }, [hidden, pushTick, dismissLatest]);

  if (hidden || !latest) return null;

  const icon =
    latest.type === "MESSAGE" ? (
      <IconMessageCircle size={20} />
    ) : latest.type === "FOLLOW" ? (
      <IconUserPlus size={20} />
    ) : latest.type === "LIKE" ? (
      <IconHeart size={20} />
    ) : (
      <IconBell size={20} />
    );

  async function open() {
    const n = latest!;
    dismissLatest();
    router.push(notificationHref(n));
    // mensagens ficam por ler até abrir a conversa (o chat limpa); o resto limpa-se aqui
    if (n.type !== "MESSAGE") {
      try {
        await markRead(n.id);
        refreshUnread();
      } catch {
        /* ignora */
      }
    }
  }

  return (
    <div
      key={pushTick}
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-3 pt-[calc(env(safe-area-inset-top,0px)+0.5rem)]"
    >
      <div className="flex w-full max-w-sm items-center gap-3 rounded-2xl border bg-white p-3 shadow-lg">
        <button onClick={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
            {icon}
          </span>
          <span className="line-clamp-2 text-sm text-navy">{latest.text}</span>
        </button>
        <button
          onClick={dismissLatest}
          aria-label="Fechar"
          className="grid size-7 shrink-0 place-items-center rounded-full text-navy/50 hover:bg-surface"
        >
          <IconX size={16} />
        </button>
      </div>
    </div>
  );
}