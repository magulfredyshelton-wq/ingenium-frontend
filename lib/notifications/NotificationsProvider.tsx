"use client";

import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { API_URL } from "@/lib/authentication/api";
import {
  getToken,
  logout,
  SESSION_CHANGED,
} from "@/lib/authentication/session";
import {
  getNotifications,
  getUnreadCount,
  type AppNotification,
} from "./api";

type Ctx = {
  unread: number;
  unreadChats: string[];
  latest: AppNotification | null;
  dismissLatest: () => void;
  pushTick: number;
  refreshUnread: () => Promise<void>;
};

const NotificationsContext = createContext<Ctx>({
  unread: 0,
  unreadChats: [],
  latest: null,
  dismissLatest: () => {},
  pushTick: 0,
  refreshUnread: async () => {},
});

export function useNotifications() {
  return useContext(NotificationsContext);
}

export function NotificationsProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: React.ReactNode;
}) {
  const [token, setToken] = useState<string | null>(null);
  const [unread, setUnread] = useState(0);
  const [unreadChats, setUnreadChats] = useState<string[]>([]);
  const [latest, setLatest] = useState<AppNotification | null>(null);
  const [pushTick, setPushTick] = useState(0);

  const refreshUnread = useCallback(async () => {
    const requestToken = getToken();
    if (!requestToken) return;

    try {
      const [count, list] = await Promise.all([
        getUnreadCount(),
        getNotifications(0, 50),
      ]);

      if (getToken() !== requestToken) return;

      setUnread(count);
      setUnreadChats([
        ...new Set(
          list
            .filter(
              (notification) =>
                notification.type === "MESSAGE" &&
                !notification.read &&
                notification.actorId,
            )
            .map((notification) => notification.actorId as string),
        ),
      ]);
    } catch {
      // Mantém o último valor durante uma falha temporária de rede.
    }
  }, []);

  const dismissLatest = useCallback(() => setLatest(null), []);

  useEffect(() => {
    const syncSession = () => setToken(enabled ? getToken() : null);
    syncSession();

    window.addEventListener(SESSION_CHANGED, syncSession);
    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener(SESSION_CHANGED, syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, [enabled]);

  useEffect(() => {
    setUnread(0);
    setUnreadChats([]);
    setLatest(null);

    if (!enabled || !token) return;

    if (!API_URL) {
      console.error(
        "Configure NEXT_PUBLIC_API_URL no .env.local do frontend.",
      );
      return;
    }

    void refreshUnread();

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),
      connectHeaders: { Authorization: `Bearer ${token}` },
      reconnectDelay: 5000,

      onConnect: () => {
        void refreshUnread();

        client.subscribe("/user/queue/notifications", (frame) => {
          if (getToken() !== token) return;

          try {
            setLatest(JSON.parse(frame.body) as AppNotification);
            setPushTick((value) => value + 1);
            void refreshUnread();
          } catch {
            console.warn("O servidor enviou uma notificação inválida.");
          }
        });
      },

      onStompError: (frame) => {
        const detail =
          `${frame.headers["message"] ?? ""} ${frame.body ?? ""}`;

        if (
          /\bAUTH_(MISSING|REQUIRED|EXPIRED|INVALID|USER_NOT_FOUND)\b/.test(
            detail,
          )
        ) {
          client.reconnectDelay = 0;
          void client.deactivate();

          if (getToken() === token || !getToken()) logout();

          console.warn(
            "STOMP notificações: sessão rejeitada.",
            detail,
          );
          return;
        }

        console.error("STOMP notificações:", detail);
      },
    });

    client.beforeConnect = async () => {
      const freshToken = getToken();

      if (!freshToken || freshToken !== token) {
        await client.deactivate();
        if (!freshToken) logout();
        return;
      }

      client.connectHeaders = {
        Authorization: `Bearer ${freshToken}`,
      };
    };

    client.activate();

    return () => {
      void client.deactivate();
    };
  }, [enabled, token, refreshUnread]);

  const value = useMemo(
    () => ({
      unread,
      unreadChats,
      latest,
      dismissLatest,
      pushTick,
      refreshUnread,
    }),
    [unread, unreadChats, latest, dismissLatest, pushTick, refreshUnread],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}