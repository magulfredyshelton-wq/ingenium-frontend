"use client";

import { callLabel } from "@/lib/chat/preview";
import { IconHistory, IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { searchUsers } from "@/lib/chat/api";
import type { UserSummary } from "@/lib/chat/types";
import { useChat } from "./chatProvider";
import { useNotifications } from "@/lib/notifications/NotificationsProvider";
import { publicUrl } from "@/lib/feed/api";

export function ConversationAvatar({
  name,
  url,
}: {
  name: string;
  url?: string | null;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const imageUrl = url
    ? /^(https?:)?\/\//i.test(url)
      ? url
      : publicUrl(url.replace(/^\/+/, ""))
    : null;

  const showImage = !!imageUrl && failedUrl !== imageUrl;

  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded-full bg-primary text-sm font-semibold text-white">
      {showImage ? (
        <img
          src={imageUrl ?? undefined}
          alt=""
          width={40}
          height={40}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailedUrl(imageUrl)}
        />
      ) : (
        name.trim().charAt(0).toUpperCase() || "?"
      )}
    </span>
  );
}

export default function ConversationList() {
  const {
    conversations,
    loadingConversations,
    connected,
    activityFor,
  } = useChat();

  const { userId } = useParams<{ userId?: string }>();
  const { unreadChats } = useNotifications();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSummary[]>([]);

  const searching = query.trim().length >= 2;

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }

    let active = true;

    const timer = setTimeout(() => {
      searchUsers(query)
        .then((users) => {
          if (active) setResults(users);
        })
        .catch(() => {
          if (active) setResults([]);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  return (
    <aside className="flex h-full flex-col border-r bg-white">
      <header className="flex items-center gap-2 p-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-semibold text-navy">
            Mensagens
          </h1>
          <p className="text-xs text-navy/60">
            {connected ? "Online" : "A conectar..."}
          </p>
        </div>
        <Link
          href="/calls"
          aria-label="Histórico de chamadas"
          title="Histórico de chamadas"
          className="grid size-10 place-items-center rounded-full bg-surface text-navy/70 hover:bg-primary/10 hover:text-primary"
        >
          <IconHistory size={20} />
        </Link>
      </header>

      <div className="px-4 pb-3">
        <label className="flex items-center gap-2 rounded-full bg-surface px-3 py-2 text-gray-400 focus-within:text-primary">
          <IconSearch size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Procurar pessoas..."
            className="min-w-0 flex-1 bg-transparent text-base text-navy outline-none md:text-sm"
          />
        </label>
      </div>

      <div className="flex-1 overflow-y-auto">
        {searching ? (
          <>
            {results.length === 0 && (
              <p className="p-4 text-sm text-gray-400">
                Ninguém encontrado.
              </p>
            )}

            {results.map((user) => (
              <Link
                key={user.id}
                href={`/chat/${user.id}`}
                onClick={() => setQuery("")}
                className="flex items-center gap-3 p-3 hover:bg-surface"
              >
                <ConversationAvatar name={user.name} />

                <span className="truncate text-sm font-semibold text-navy">
                  {user.name}
                </span>
              </Link>
            ))}
          </>
        ) : (
          <>
            {loadingConversations && (
              <p className="p-4 text-sm">A carregar...</p>
            )}

            {conversations.map((conversation) => {
              const activity = activityFor(
                conversation.otherUserId,
              );

              const unreadMsg = unreadChats.includes(
                conversation.otherUserId,
              );

              return (
                <Link
                  key={conversation.roomId}
                  href={`/chat/${conversation.otherUserId}`}
                  className={`flex items-center gap-3 p-3 ${
                    conversation.otherUserId === userId
                      ? "bg-primary/10"
                      : "hover:bg-surface"
                  }`}
                >
                  <ConversationAvatar
                    name={conversation.otherUserName}
                    url={conversation.otherUserAvatarUrl}
                  />

                  <span className="min-w-0 flex-1">
                    <span
                      className={`block truncate text-sm text-navy ${
                        unreadMsg
                          ? "font-bold"
                          : "font-semibold"
                      }`}
                    >
                      {conversation.otherUserName}
                    </span>

                    <span
                      className={`block truncate text-xs ${
                        activity
                          ? "font-medium text-primary"
                          : unreadMsg
                            ? "font-semibold text-navy"
                            : "text-navy/60"
                      }`}
                    >
                      {activity === "RECORDING"
                        ? "A gravar áudio..."
                        : activity === "TYPING"
                          ? "A escrever..."
                          : conversation.lastMessage.startsWith("{")
                            ? callLabel(conversation.lastMessage)
                            : conversation.lastMessage}
                    </span>
                  </span>

                  <span className="text-xs text-navy/50">
                    {new Date(
                      conversation.lastMessageAt,
                    ).toLocaleTimeString("pt-PT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>

                  {unreadMsg && (
                    <span
                      className="size-2.5 shrink-0 rounded-full bg-red-500"
                      aria-label="Mensagem nova"
                    />
                  )}
                </Link>
              );
            })}
          </>
        )}
      </div>
    </aside>
  );
}