"use client";

import {
  IconHeart,
  IconMessageCircle,
  IconMessages,
  IconNews,
  IconUserPlus,
  IconFilePlus,
  IconFileCheck,
} from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { getSession } from "@/lib/authentication/session";
import {
  getNotifications,
  markAllRead,
  markRead,
  notificationHref,
  type AppNotification,
  type NotificationType,
} from "@/lib/notifications/api";
import { useNotifications } from "@/lib/notifications/NotificationsProvider";
import { timeAgo } from "@/lib/time";

const ICON: Record<NotificationType, React.ReactNode> = {
  MESSAGE: <IconMessages size={20} />,
  POST: <IconNews size={20} />,
  LIKE: <IconHeart size={20} />,
  COMMENT: <IconMessageCircle size={20} />,
  FOLLOW: <IconUserPlus size={20} />,
  APPLICATION: <IconFilePlus size={20} />,
  APPLICATION_UPDATE: <IconFileCheck size={20} />,
};

export default function NotificationsPage() {
  const router = useRouter();
  const { unread, pushTick, refreshUnread } = useNotifications();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setError(false);
    try {
      setItems(await getNotifications());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!getSession()) {
      router.replace("/login");
      return;
    }
    load();
  }, [router, load, pushTick]);

  async function open(n: AppNotification) {
    if (!n.read) {
      setItems((prev) =>
        prev.map((i) => (i.id === n.id ? { ...i, read: true } : i)),
      );
      try {
        await markRead(n.id);
        refreshUnread();
      } catch {
        /* a navegação continua mesmo assim */
      }
    }
    router.push(notificationHref(n));
  }

  async function readAll() {
    setItems((prev) => prev.map((i) => ({ ...i, read: true })));
    try {
      await markAllRead();
    } finally {
      refreshUnread();
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-3 p-4 pb-24 md:pb-4">
      <div className="flex items-center gap-2">
        <h1 className="flex-1 text-lg font-semibold text-navy">Notificações</h1>
        {unread > 0 && (
          <button
            onClick={readAll}
            className="text-sm font-medium text-primary"
          >
            Marcar todas como lidas
          </button>
        )}
      </div>

      {loading && (
        <p className="text-sm text-navy/60">A carregar...</p>
      )}

      {error && (
        <p className="text-sm text-red-600">
          Não foi possível carregar as notificações.{" "}
          <button className="underline" onClick={load}>
            Tentar de novo
          </button>
        </p>
      )}

      {!loading && !error && items.length === 0 && (
        <p className="py-10 text-center text-sm text-navy/60">
          Ainda não tens notificações.
        </p>
      )}

      <ul className="space-y-2">
        {items.map((n) => (
          <li key={n.id}>
            <button
              onClick={() => open(n)}
              className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left ${
                n.read ? "bg-white" : "border-primary/30 bg-primary/5"
              }`}
            >
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-full ${
                  n.read
                    ? "bg-surface text-navy/60"
                    : "bg-primary text-white"
                }`}
              >
                {ICON[n.type]}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block break-words text-sm text-navy ${
                    n.read ? "" : "font-semibold"
                  }`}
                >
                  {n.text}
                </span>
                <span className="text-xs text-navy/50">
                  {timeAgo(n.createdAt)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
