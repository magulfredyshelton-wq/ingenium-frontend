"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { previewOf } from "@/lib/chat/preview";
import {
  getSession,
  getToken,
  getTokenExpiresAt,
  logout,
  SESSION_CHANGED,
} from "@/lib/authentication/session";
import {
  deleteChatMessage,
  forwardChatMessage,
  getConversation,
  getHistory,
  markMessagesRead,
  uploadChatFile,
} from "@/lib/chat/api";
import { useChatSocket } from "@/lib/chat/useChatSocket";
import {
  applyReadReceipt,
  mergeMessages,
  type MessagesByRoom,
} from "./messageState";
import { useCall, type CallEvent } from "@/lib/call/useCall";
import CallOverlay from "@/lib/call/CallOverlay";
import type {
  ChatActivity,
  ChatActivityState,
  ChatEvent,
  Conversation,
  MessagesRead,
  ResponseMessage,
} from "@/lib/chat/types";

type ChatContextValue = {
  myId: string | null;
  connected: boolean;
  conversations: Conversation[];
  loadingConversations: boolean;
  messagesFor: (otherUserId: string) => ResponseMessage[];
  loadHistory: (otherUserId: string) => Promise<void>;
  sendMessage: (
    recipientId: string,
    text: string,
    replyToMessageId?: string,
  ) => boolean;
  sendFile: (
    recipientId: string,
    file: File,
    durationSeconds?: number,
    caption?: string,
    replyToMessageId?: string,
  ) => Promise<void>;
  activityFor: (otherUserId: string) => ChatActivityState | null;
  sendActivity: (
    recipientId: string,
    state: ChatActivityState,
    sourceId: string,
  ) => boolean;
  deleteMessage: (messageId: string) => Promise<ResponseMessage>;
  forwardMessage: (
    messageId: string,
    recipientId: string,
  ) => Promise<ResponseMessage>;
  markRead: (
    otherUserId: string,
    messageIds: string[],
  ) => Promise<void>;
  startCall: (
    roomId: string,
    otherName: string,
    video: boolean,
  ) => void;
  callBusy: boolean;
};

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChat() {
  const context = useContext(ChatContext);

  if (!context) {
    throw new Error(
      "useChat tem de ser usado dentro do ChatProvider",
    );
  }

  return context;
}

type Auth = {
  token: string;
  userId: string;
};

type Activity = {
  state: "TYPING" | "RECORDING";
  expiresAt: number;
};

type OutboundActivity = {
  recipientId: string;
  sourceId: string;
};

export function ChatProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [auth, setAuth] = useState<Auth | null>(null);
  const authRef = useRef<Auth | null>(null);
  const sessionGeneration = useRef(0);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const conversationsRef = useRef<Conversation[]>([]);
  const conversationRequest = useRef(0);
  const conversationSequence = useRef(0);
  const conversationVersions = useRef(new Map<string, number>());
  const deletedMessages = useRef(new Map<string, string>());

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [messagesByRoom, setMessagesByRoom] = useState<MessagesByRoom>({});
  const [activities, setActivities] = useState<Record<string, Activity>>({});

  const activityTimes = useRef(new Map<string, number>());
  const outboundActivity = useRef<OutboundActivity | null>(null);
  const readReceipts = useRef(new Map<string, string>());
  const pendingRead = useRef(new Set<string>());

  useEffect(() => {
    let expiry: ReturnType<typeof setTimeout> | undefined;

    const syncSession = () => {
      if (expiry) clearTimeout(expiry);

      const session = getSession();

      const next = session
        ? {
            token: session.token,
            userId: session.userId,
          }
        : null;

      const previous = authRef.current;

      if (
        previous?.token !== next?.token ||
        previous?.userId !== next?.userId
      ) {
        sessionGeneration.current++;
        authRef.current = next;

        conversationsRef.current = [];
        conversationSequence.current = 0;
        conversationVersions.current.clear();
        deletedMessages.current.clear();
        outboundActivity.current = null;
        activityTimes.current.clear();
        readReceipts.current.clear();
        pendingRead.current.clear();

        setConversations([]);
        setMessagesByRoom({});
        setActivities({});
        setLoadingConversations(Boolean(next));
        setAuth(next);
      }

      // sem sessão: fica inactivo (o AppFrame é que manda para o login nas páginas privadas)
      if (!next) {
        return;
      }

      const expiresAt = getTokenExpiresAt(next.token);

      if (expiresAt) {
        expiry = setTimeout(
          () => logout(),
          Math.min(expiresAt - Date.now(), 2_147_483_647),
        );
      }
    };

    syncSession();

    window.addEventListener(SESSION_CHANGED, syncSession);
    window.addEventListener("storage", syncSession);

    return () => {
      if (expiry) clearTimeout(expiry);

      window.removeEventListener(SESSION_CHANGED, syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, []);

  const refreshConversations = useCallback(async () => {
    const requestAuth = authRef.current;
    if (!requestAuth) return;

    const generation = sessionGeneration.current;
    const requestId = ++conversationRequest.current;
    const requestVersion = conversationSequence.current;

    try {
      const result = await getConversation();

      if (
        generation !== sessionGeneration.current ||
        getToken() !== requestAuth.token ||
        requestId !== conversationRequest.current
      ) {
        return;
      }

      setConversations((previous) => {
        const next = result
          .map((conversation) => {
            const cached = previous.find(
              (item) => item.roomId === conversation.roomId,
            );

            const changedDuringRequest =
              (conversationVersions.current.get(
                conversation.roomId,
              ) ?? 0) > requestVersion;

            return cached &&
              (cached.lastMessageAt > conversation.lastMessageAt ||
                (changedDuringRequest &&
                  cached.lastMessageAt === conversation.lastMessageAt))
              ? {
                  ...conversation,
                  lastMessage: cached.lastMessage,
                  lastMessageAt: cached.lastMessageAt,
                }
              : conversation;
          })
          .sort((a, b) =>
            b.lastMessageAt.localeCompare(a.lastMessageAt),
          );

        conversationsRef.current = next;
        return next;
      });
    } catch {
      // Mantém as conversas durante uma falha temporária.
    } finally {
      if (generation === sessionGeneration.current) {
        setLoadingConversations(false);
      }
    }
  }, []);

  useEffect(() => {
    if (auth) void refreshConversations();
  }, [auth, refreshConversations]);

  const handleIncoming = useCallback(
    (incoming: ResponseMessage) => {
      if (!authRef.current) return;

      const deletedAt =
        incoming.deletedAt ??
        deletedMessages.current.get(incoming.id) ??
        null;

      if (deletedAt) {
        deletedMessages.current.set(incoming.id, deletedAt);
      }

      const message = deletedAt
        ? {
            ...incoming,
            deletedAt,
            message: null,
            attachment: null,
            replyTo: null,
          }
        : incoming;

      conversationVersions.current.set(
        message.roomId,
        ++conversationSequence.current,
      );

      setMessagesByRoom((previous) =>
        mergeMessages(previous, [message], readReceipts.current),
      );

      if (message.senderId !== authRef.current.userId) {
        setActivities((previous) => {
          if (!previous[message.senderId]) return previous;

          const next = { ...previous };
          delete next[message.senderId];
          return next;
        });
      }

      if (
        !conversationsRef.current.some(
          (conversation) => conversation.roomId === message.roomId,
        )
      ) {
        void refreshConversations();
        return;
      }

      setConversations((previous) => {
        const next = previous
          .map((conversation) =>
            conversation.roomId === message.roomId &&
            message.sentAt >= conversation.lastMessageAt
              ? {
                  ...conversation,
                  lastMessage: previewOf(message),
                  lastMessageAt: message.sentAt,
                }
              : conversation,
          )
          .sort((a, b) =>
            b.lastMessageAt.localeCompare(a.lastMessageAt),
          );

        conversationsRef.current = next;
        return next;
      });
    },
    [refreshConversations],
  );

  const handleRead = useCallback((receipt: MessagesRead) => {
    for (const id of receipt.messageIds) {
      if (!readReceipts.current.has(id)) {
        readReceipts.current.set(id, receipt.readAt);
      }
    }

    setMessagesByRoom((previous) =>
      applyReadReceipt(previous, receipt),
    );
  }, []);

  const handleChatEvent = useCallback(
    (event: ChatEvent) => {
      if (event.type === "MESSAGE_DELETED") {
        handleIncoming(event.payload.message);
      } else if (event.type === "MESSAGES_READ") {
        handleRead(event.payload);
      }
    },
    [handleIncoming, handleRead],
  );

  const handleActivity = useCallback((event: ChatActivity) => {
    const current = authRef.current;

    if (
      !current ||
      event.recipientId !== current.userId ||
      event.senderId === current.userId
    ) {
      return;
    }

    const timestamp = Date.parse(event.sentAt);

    if (
      !Number.isFinite(timestamp) ||
      timestamp <
        (activityTimes.current.get(event.senderId) ?? 0)
    ) {
      return;
    }

    activityTimes.current.set(event.senderId, timestamp);

    setActivities((previous) => {
      const next = { ...previous };

      if (event.state === "IDLE" || event.expiresInMs <= 0) {
        delete next[event.senderId];
      } else {
        next[event.senderId] = {
          state: event.state,
          expiresAt:
            Date.now() + Math.min(event.expiresInMs, 6000),
        };
      }

      return next;
    });
  }, []);

  useEffect(() => {
    const expiry = Math.min(
      ...Object.values(activities).map(
        (activity) => activity.expiresAt,
      ),
    );

    if (!Number.isFinite(expiry)) return;

    const timer = setTimeout(() => {
      setActivities((previous) =>
        Object.fromEntries(
          Object.entries(previous).filter(
            ([, activity]) => activity.expiresAt > Date.now(),
          ),
        ),
      );
    }, Math.max(0, expiry - Date.now()) + 10);

    return () => clearTimeout(timer);
  }, [activities]);

  const callEventRef = useRef<(event: CallEvent) => void>(() => {});

  const handleCallEvent = useCallback(
    (event: CallEvent) => callEventRef.current(event),
    [],
  );

  const {
    connected,
    send,
    sendCall,
    sendActivity: publishActivity,
  } = useChatSocket(
    auth?.token ?? null,
    handleIncoming,
    handleCallEvent,
    handleActivity,
    handleChatEvent,
  );

  useEffect(() => {
    if (connected) void refreshConversations();
  }, [connected, refreshConversations]);

  const call = useCall(sendCall);

  useEffect(() => {
    callEventRef.current = call.handleCallEvent;
  }, [call.handleCallEvent]);

  const {
    hangUp,
    startCall: startCallRaw,
  } = call;

  useEffect(
    () => () => hangUp(),
    [auth?.token, hangUp],
  );

  useEffect(() => {
    if (!connected) {
      outboundActivity.current = null;
      setActivities({});
    }
  }, [connected]);

  const startCall = useCallback(
    (roomId: string, otherName: string, video: boolean) => {
      if (connected) {
        void startCallRaw(roomId, otherName, video);
      }
    },
    [connected, startCallRaw],
  );

  const loadHistory = useCallback(
    async (otherUserId: string) => {
      const requestAuth = authRef.current;
      if (!requestAuth) return;

      const generation = sessionGeneration.current;
      const history = await getHistory(otherUserId);

      if (
        generation !== sessionGeneration.current ||
        getToken() !== requestAuth.token
      ) {
        return;
      }

      for (const message of history) {
        if (message.deletedAt) {
          deletedMessages.current.set(
            message.id,
            message.deletedAt,
          );
        }
      }

      setMessagesByRoom((previous) =>
        mergeMessages(previous, history, readReceipts.current),
      );

      if (
        history.length &&
        !conversationsRef.current.some(
          (item) => item.roomId === history[0].roomId,
        )
      ) {
        void refreshConversations();
      }
    },
    [refreshConversations],
  );

  const messagesFor = useCallback(
    (otherUserId: string) => {
      const conversation = conversations.find(
        (item) => item.otherUserId === otherUserId,
      );

      return conversation
        ? messagesByRoom[conversation.roomId] ?? []
        : [];
    },
    [conversations, messagesByRoom],
  );

  const sendMessage = useCallback(
    (
      recipientId: string,
      text: string,
      replyToMessageId?: string,
    ) => {
      const message = text.trim();

      return Boolean(
        message &&
          send(
            recipientId,
            message,
            undefined,
            replyToMessageId,
          ),
      );
    },
    [send],
  );

  const sendFile = useCallback(
    async (
      recipientId: string,
      file: File,
      durationSeconds?: number,
      caption?: string,
      replyToMessageId?: string,
    ) => {
      const requestToken = getToken();

      if (!connected || !requestToken) {
        throw new Error(
          "Sem ligação ao servidor. Tente de novo.",
        );
      }

      const uploaded = await uploadChatFile(
        recipientId,
        file,
        durationSeconds,
      );

      if (
        getToken() !== requestToken ||
        !send(
          recipientId,
          caption?.trim() || null,
          uploaded.fileId,
          replyToMessageId,
        )
      ) {
        throw new Error(
          "A ligação foi interrompida. Volte a enviar o ficheiro.",
        );
      }
    },
    [connected, send],
  );

  const activityFor = useCallback(
    (otherUserId: string) => {
      const activity = activities[otherUserId];

      return activity && activity.expiresAt > Date.now()
        ? activity.state
        : null;
    },
    [activities],
  );

  const sendActivity = useCallback(
    (
      recipientId: string,
      state: ChatActivityState,
      sourceId: string,
    ) => {
      const previous = outboundActivity.current;

      if (state === "IDLE") {
        if (
          previous?.recipientId !== recipientId ||
          previous.sourceId !== sourceId
        ) {
          return false;
        }

        outboundActivity.current = null;
        return publishActivity(recipientId, "IDLE");
      }

      if (!connected) return false;

      if (
        previous &&
        (previous.recipientId !== recipientId ||
          previous.sourceId !== sourceId)
      ) {
        publishActivity(previous.recipientId, "IDLE");
      }

      const sent = publishActivity(recipientId, state);

      if (sent) {
        outboundActivity.current = {
          recipientId,
          sourceId,
        };
      }

      return sent;
    },
    [connected, publishActivity],
  );

  const deleteMessage = useCallback(
    async (messageId: string) => {
      const token = getToken();
      const generation = sessionGeneration.current;

      if (!token) {
        throw new Error(
          "Entre novamente para apagar a mensagem.",
        );
      }

      const message = await deleteChatMessage(messageId);

      if (
        generation !== sessionGeneration.current ||
        getToken() !== token
      ) {
        throw new Error("A sessão foi alterada.");
      }

      handleIncoming(message);
      return message;
    },
    [handleIncoming],
  );

  const forwardMessage = useCallback(
    async (messageId: string, recipientId: string) => {
      const token = getToken();
      const generation = sessionGeneration.current;

      if (!token) {
        throw new Error(
          "Entre novamente para encaminhar a mensagem.",
        );
      }

      const message = await forwardChatMessage(
        messageId,
        recipientId,
      );

      if (
        generation !== sessionGeneration.current ||
        getToken() !== token
      ) {
        throw new Error("A sessão foi alterada.");
      }

      handleIncoming(message);
      return message;
    },
    [handleIncoming],
  );

  const markRead = useCallback(
    async (otherUserId: string, messageIds: string[]) => {
      if (document.visibilityState !== "visible") return;

      const token = getToken();
      const generation = sessionGeneration.current;

      if (!token) return;

      const ids = [...new Set(messageIds)].filter(
        (id) =>
          !pendingRead.current.has(id) &&
          !readReceipts.current.has(id),
      );

      ids.forEach((id) => pendingRead.current.add(id));

      try {
        for (let start = 0; start < ids.length; start += 200) {
          if (
            generation !== sessionGeneration.current ||
            getToken() !== token
          ) {
            return;
          }

          const receipt = await markMessagesRead(
            otherUserId,
            ids.slice(start, start + 200),
          );

          if (
            generation !== sessionGeneration.current ||
            getToken() !== token
          ) {
            return;
          }

          handleRead(receipt);
        }
      } finally {
        if (generation === sessionGeneration.current) {
          ids.forEach((id) =>
            pendingRead.current.delete(id),
          );
        }
      }
    },
    [handleRead],
  );

  const callBusy = call.call.status !== "idle";

  const value = useMemo(
    () => ({
      myId: auth?.userId ?? null,
      connected,
      conversations,
      loadingConversations,
      messagesFor,
      loadHistory,
      sendMessage,
      sendFile,
      activityFor,
      sendActivity,
      deleteMessage,
      forwardMessage,
      markRead,
      startCall,
      callBusy,
    }),
    [
      auth,
      connected,
      conversations,
      loadingConversations,
      messagesFor,
      loadHistory,
      sendMessage,
      sendFile,
      activityFor,
      sendActivity,
      deleteMessage,
      forwardMessage,
      markRead,
      startCall,
      callBusy,
    ],
  );

  // O provider vive em toda a app (AppFrame): as chamadas tocam em qualquer página.
  // Enquanto a sessão ainda não foi lida, as páginas aparecem na mesma (sem chamadas).
  return (
    <ChatContext.Provider value={value}>
      {children}
      {auth && (
        <CallOverlay c={call} contacts={conversations} myId={auth.userId} />
      )}
    </ChatContext.Provider>
  );
}