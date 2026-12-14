"use client";

import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/authentication/api";
import {
  getToken,
  logout,
  SESSION_CHANGED,
} from "@/lib/authentication/session";
import type { CallAction, CallEvent } from "@/lib/call/useCall";
import type {
  ChatActivity,
  ChatActivityState,
  ChatEvent,
  ChatMessagePayLoad,
  ResponseMessage,
} from "./types";

function validMessage(value: ResponseMessage): boolean {
  return Boolean(
    value &&
      typeof value.id === "string" &&
      typeof value.roomId === "string" &&
      typeof value.senderId === "string" &&
      typeof value.sentAt === "string",
  );
}

export function useChatSocket(
  token: string | null,
  onMessage: (message: ResponseMessage) => void,
  onCallEvent: (event: CallEvent) => void,
  onActivity: (event: ChatActivity) => void,
  onChatEvent: (event: ChatEvent) => void,
) {
  const clientRef = useRef<Client | null>(null);
  const connectionTokenRef = useRef<string | null>(null);
  const callbacks = useRef({
    onMessage,
    onCallEvent,
    onActivity,
    onChatEvent,
  });

  const [connected, setConnected] = useState(false);
  const [currentToken, setCurrentToken] = useState<string | null>(token);

  useEffect(() => {
    callbacks.current = {
      onMessage,
      onCallEvent,
      onActivity,
      onChatEvent,
    };
  }, [onMessage, onCallEvent, onActivity, onChatEvent]);

  useEffect(() => {
    const syncSession = () =>
      setCurrentToken(token && getToken() === token ? token : null);

    syncSession();

    window.addEventListener(SESSION_CHANGED, syncSession);
    window.addEventListener("storage", syncSession);

    return () => {
      window.removeEventListener(SESSION_CHANGED, syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, [token]);

  useEffect(() => {
    if (!currentToken || !API_URL) return;

    const active = () =>
      clientRef.current === client &&
      client.connected &&
      getToken() === currentToken;

    const client = new Client({
      webSocketFactory: () => new SockJS(`${API_URL}/ws`),
      connectHeaders: {
        Authorization: `Bearer ${currentToken}`,
      },
      reconnectDelay: 5000,

      onConnect: () => {
        if (!active()) {
          void client.deactivate();
          return;
        }

        setConnected(true);

        client.subscribe("/user/queue/messages", (frame) => {
          if (!active()) return;

          try {
            const message = JSON.parse(frame.body) as ResponseMessage;

            if (!validMessage(message)) {
              throw new Error("Mensagem inválida");
            }

            callbacks.current.onMessage(message);
          } catch {
            console.warn("O servidor enviou uma mensagem inválida.");
          }
        });

        client.subscribe("/user/queue/calls", (frame) => {
          if (!active()) return;

          try {
            callbacks.current.onCallEvent(
              JSON.parse(frame.body) as CallEvent,
            );
          } catch {
            console.warn(
              "O servidor enviou um evento de chamada inválido.",
            );
          }
        });

        client.subscribe("/user/queue/chat.activity", (frame) => {
          if (!active()) return;

          try {
            const event = JSON.parse(frame.body) as ChatActivity;

            if (
              !event ||
              !["TYPING", "RECORDING", "IDLE"].includes(event.state) ||
              typeof event.senderId !== "string" ||
              typeof event.recipientId !== "string" ||
              typeof event.sentAt !== "string" ||
              !Number.isFinite(event.expiresInMs)
            ) {
              return;
            }

            callbacks.current.onActivity(event);
          } catch {
            console.warn(
              "O servidor enviou um estado de conversa inválido.",
            );
          }
        });

        client.subscribe("/user/queue/chat.events", (frame) => {
          if (!active()) return;

          try {
            const event = JSON.parse(frame.body) as ChatEvent;

            if (
              event.type === "MESSAGE_DELETED" &&
              validMessage(event.payload?.message)
            ) {
              callbacks.current.onChatEvent(event);
            } else if (
              event.type === "MESSAGES_READ" &&
              event.payload &&
              typeof event.payload.roomId === "string" &&
              typeof event.payload.readAt === "string" &&
              Array.isArray(event.payload.messageIds)
            ) {
              callbacks.current.onChatEvent(event);
            }
          } catch {
            console.warn(
              "O servidor enviou uma atualização de conversa inválida.",
            );
          }
        });
      },

      onWebSocketClose: () => {
        if (clientRef.current === client) {
          setConnected(false);
        }
      },

      onDisconnect: () => {
        if (clientRef.current === client) {
          setConnected(false);
        }
      },

      onStompError: (frame) => {
        if (clientRef.current !== client) return;

        setConnected(false);

        const detail =
          `${frame.headers["message"] ?? ""} ${frame.body ?? ""}`;

        if (
          /\bAUTH_(MISSING|REQUIRED|EXPIRED|INVALID|USER_NOT_FOUND)\b/.test(
            detail,
          )
        ) {
          client.reconnectDelay = 0;
          void client.deactivate();

          if (getToken() === currentToken || !getToken()) {
            logout();
          }

          console.warn("STOMP chat: sessão rejeitada.", detail);
          return;
        }

        console.error("STOMP chat:", detail);
      },
    });

    client.beforeConnect = async () => {
      const freshToken = getToken();

      if (!freshToken || freshToken !== currentToken) {
        await client.deactivate();

        if (!freshToken) logout();
        return;
      }

      client.connectHeaders = {
        Authorization: `Bearer ${freshToken}`,
      };
    };

    clientRef.current = client;
    connectionTokenRef.current = currentToken;
    client.activate();

    return () => {
      if (clientRef.current === client) {
        clientRef.current = null;
        connectionTokenRef.current = null;
        setConnected(false);
      }

      void client.deactivate();
    };
  }, [currentToken]);

  const publish = useCallback(
    (destination: string, payload: object): boolean => {
      const client = clientRef.current;

      if (
        !client?.connected ||
        !connectionTokenRef.current ||
        getToken() !== connectionTokenRef.current
      ) {
        return false;
      }

      try {
        client.publish({
          destination,
          body: JSON.stringify(payload),
        });

        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const send = useCallback(
    (
      recipientId: string,
      message: string | null,
      fileId?: string,
      replyToMessageId?: string,
    ) => {
      const payload: ChatMessagePayLoad = {
        recipientId,
        message,
        fileId,
        replyToMessageId,
      };

      return publish("/app/chat.send", payload);
    },
    [publish],
  );

  const sendActivity = useCallback(
    (recipientId: string, state: ChatActivityState) =>
      publish("/app/chat.activity", {
        recipientId,
        state,
      }),
    [publish],
  );

  const sendCall = useCallback(
    (action: CallAction, roomId: string, video?: boolean, userId?: string) => {
      publish(
        `/app/call.${action}`,
        action === "invite"
          ? { roomId, video: !!video }
          : action === "add"
            ? { roomId, userId }
            : { roomId },
      );
    },
    [publish],
  );

  return {
    connected,
    send,
    sendCall,
    sendActivity,
  };
}