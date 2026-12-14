"use client";

import { IconBell } from "@tabler/icons-react";
import Link from "next/link";
import { useNotifications } from "./NotificationsProvider";

export default function NotificationBell() {
  const { unread } = useNotifications();

  return (
    <Link
      href="/notifications"
      aria-label={
        unread > 0 ? `Notificações (${unread} por ler)` : "Notificações"
      }
      className="relative grid size-10 place-items-center rounded-full text-navy/70 hover:bg-surface"
    >
      <IconBell size={24} />
      {unread > 0 && (
        <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-[18px] text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </Link>
  );
}
