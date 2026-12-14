"use client";

import {
  IconArrowLeft,
  IconMessageCircle,
  IconPhone,
  IconPhoneIncoming,
  IconPhoneOutgoing,
  IconPhoneX,
  IconVideo,
} from "@tabler/icons-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { getCallHistory } from "@/lib/chat/api";
import { useChat } from "@/lib/chat/chatProvider";
import { ConversationAvatar } from "@/lib/chat/ConversationList";
import { formatDuration } from "@/lib/chat/preview";
import type { CallHistoryItem } from "@/lib/chat/types";

const PAGE = 50;

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Hoje";
  if (d.toDateString() === yesterday.toDateString()) return "Ontem";
  return d.toLocaleDateString("pt-PT", { weekday: "long", day: "numeric", month: "long" });
}

/** Perdida = alguém me ligou e eu não atendi (ou recusei). */
function isMissed(c: CallHistoryItem) {
  return !c.outgoing && (c.status === "MISSED" || c.status === "REJECTED");
}

function describe(c: CallHistoryItem) {
  const kind = c.video ? "Vídeo" : "Voz";
  if (c.status === "ENDED") return `${kind} · ${formatDuration(c.seconds)}`;
  if (c.status === "REJECTED") return c.outgoing ? `${kind} · recusada` : `${kind} · recusaste`;
  if (c.status === "MISSED") return c.outgoing ? `${kind} · sem resposta` : `${kind} · perdida`;
  return kind;
}

/** Histórico de chamadas (abre a partir do botão Conversas). */
export default function CallsPage() {
  const { startCall, callBusy, connected } = useChat();
  const [items, setItems] = useState<CallHistoryItem[] | null>(null);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "missed">("all");

  const load = useCallback(async () => {
    setError("");
    try {
      const first = await getCallHistory(0, PAGE);
      setItems(first);
      setPage(0);
      setHasMore(first.length === PAGE);
    } catch {
      setItems([]);
      setError("Não foi possível carregar o histórico de chamadas.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function more() {
    setLoadingMore(true);
    try {
      const next = await getCallHistory(page + 1, PAGE);
      setItems((prev) => [...(prev ?? []), ...next]);
      setPage(page + 1);
      setHasMore(next.length === PAGE);
    } catch {
      setError("Não foi possível carregar mais chamadas.");
    } finally {
      setLoadingMore(false);
    }
  }

  const groups = useMemo(() => {
    const list = (items ?? []).filter((c) => filter === "all" || isMissed(c));
    const map = new Map<string, CallHistoryItem[]>();
    for (const c of list) {
      const key = dayLabel(c.at);
      map.set(key, [...(map.get(key) ?? []), c]);
    }
    return [...map.entries()];
  }, [items, filter]);

  return (
    <div className="mx-auto max-w-2xl pb-24 md:pb-6">
      <header className="sticky top-0 z-10 flex items-center gap-3 border-b bg-white/95 px-4 py-3 backdrop-blur">
        <Link href="/chat" aria-label="Voltar às conversas" className="grid size-9 place-items-center rounded-full hover:bg-surface">
          <IconArrowLeft size={22} className="text-navy" />
        </Link>
        <h1 className="flex-1 text-lg font-semibold text-navy">Chamadas</h1>
      </header>

      <div className="flex gap-2 px-4 py-3">
        {(
          [
            ["all", "Todas"],
            ["missed", "Perdidas"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setFilter(value)}
            aria-pressed={filter === value}
            className={`rounded-full px-4 py-1.5 text-sm font-medium ${
              filter === value ? "bg-primary text-white" : "bg-surface text-navy/70"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mx-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}{" "}
          <button onClick={() => void load()} className="underline">
            Tentar de novo
          </button>
        </p>
      )}

      {items === null && (
        <div className="space-y-2 px-4">
          <div className="skeleton h-16" />
          <div className="skeleton h-16" />
          <div className="skeleton h-16" />
        </div>
      )}

      {items !== null && groups.length === 0 && !error && (
        <p className="px-4 py-10 text-center text-sm text-navy/60">
          {filter === "missed" ? "Não tens chamadas perdidas." : "Ainda não fizeste nem recebeste chamadas."}
        </p>
      )}

      {groups.map(([day, list]) => (
        <section key={day} className="fade-in">
          <h2 className="px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-navy/50">{day}</h2>
          <ul>
            {list.map((c) => {
              const missed = isMissed(c);
              const Arrow = missed ? IconPhoneX : c.outgoing ? IconPhoneOutgoing : IconPhoneIncoming;
              return (
                <li key={c.id} className="flex items-center gap-3 px-4 py-2 hover:bg-surface">
                  <Link href={`/profile/${c.otherUserId}`} aria-label={`Perfil de ${c.otherUserName}`}>
                    <ConversationAvatar name={c.otherUserName} url={c.otherUserAvatarUrl} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm font-semibold ${missed ? "text-red-600" : "text-navy"}`}>
                      {c.otherUserName}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-navy/60">
                      <Arrow size={14} className={missed ? "text-red-500" : c.outgoing ? "text-primary" : "text-green-600"} />
                      {describe(c)} ·{" "}
                      {new Date(c.at).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <Link
                    href={`/chat/${c.otherUserId}`}
                    aria-label="Abrir conversa"
                    className="grid size-9 place-items-center rounded-full text-navy/60 hover:bg-white"
                  >
                    <IconMessageCircle size={20} />
                  </Link>
                  <button
                    onClick={() => startCall(c.roomId, c.otherUserName, c.video)}
                    disabled={callBusy || !connected}
                    aria-label={c.video ? "Ligar outra vez (vídeo)" : "Ligar outra vez"}
                    className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 disabled:opacity-40"
                  >
                    {c.video ? <IconVideo size={19} /> : <IconPhone size={19} />}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {hasMore && (
        <button
          onClick={() => void more()}
          disabled={loadingMore}
          className="mx-auto mt-4 block rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          {loadingMore ? "A carregar..." : "Ver mais"}
        </button>
      )}
    </div>
  );
}