"use client";

import {
  IconHistory,
  IconPlayerStop,
  IconPlus,
  IconSend,
  IconSparkles,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import RichMessage from "./RichMessage";
import type { InsightKind } from "./types";
import { useAiChat } from "./useAiChat";

const CHIPS: { kind: InsightKind; label: string }[] = [
  { kind: "jobs", label: "Vagas para mim" },
  { kind: "partners", label: "Parceiros" },
  { kind: "profile", label: "Melhorar o meu perfil" },
];

export default function AiBubble() {
  const chat = useAiChat();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<"chat" | "history">("chat");
  const [text, setText] = useState("");
  const [isStudent, setIsStudent] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  // as opções só fazem sentido para estudantes (o tipo fica guardado no login)
  useEffect(() => {
    setIsStudent(localStorage.getItem("type") === "STUDENT");
  }, [pathname]);

   // posição: sobe para não tapar a barra de baixo (menu) nem a barra de escrever (conversa)
  const inChatRoom = pathname.startsWith("/chat/");
  const position = inChatRoom
    ? "bottom-24 right-4 md:right-6"
    : "bottom-20 right-4 md:bottom-6 md:right-6";
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat.messages, tab, open]);

  function openPanel() {
    setOpen(true);
    chat.init();
  }

  function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!text.trim() || chat.busy) return;
    chat.send(text);
    setText("");
  }

  function handleChip(kind: InsightKind) {
    // em "Parceiros" e "Perfil", o texto escrito serve de objetivo
    chat.askInsight(kind, text);
    if (kind !== "jobs") setText("");
  }

  if (!open) {
    return (
      <button
        onClick={openPanel}
        aria-label="Abrir o Ingenium IA"
        className={`fixed ${position} z-40 grid size-14 place-items-center rounded-full bg-primary text-white shadow-lg transition hover:brightness-110`}
      >
        <IconSparkles size={26} />
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-white shadow-2xl md:inset-auto md:bottom-6 md:right-6 md:h-[34rem] md:w-96 md:rounded-2xl md:border">
      <header className="flex items-center gap-1 border-b p-3">
        <span className="grid size-9 place-items-center rounded-full bg-primary text-white">
          <IconSparkles size={20} />
        </span>
        <p className="ml-2 flex-1 font-semibold text-navy">Ingenium IA</p>
        <button
          aria-label="Histórico"
          onClick={() => setTab(tab === "history" ? "chat" : "history")}
          className={`grid size-9 place-items-center rounded-full hover:bg-surface ${tab === "history" ? "text-primary" : "text-navy"}`}
        >
          <IconHistory size={20} />
        </button>
        <button
          aria-label="Nova conversa"
          disabled={chat.busy}
          onClick={async () => {
            await chat.newConversation();
            setTab("chat");
          }}
          className="grid size-9 place-items-center rounded-full text-navy hover:bg-surface disabled:opacity-40"
        >
          <IconPlus size={20} />
        </button>
        <button
          aria-label="Fechar"
          onClick={() => setOpen(false)}
          className="grid size-9 place-items-center rounded-full text-navy hover:bg-surface"
        >
          <IconX size={20} />
        </button>
      </header>

      {tab === "history" ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-2">
          {chat.conversations.length === 0 && (
            <p className="p-4 text-center text-sm text-navy/60">
              Ainda não há conversas.
            </p>
          )}
          {chat.conversations.map((c) => (
            <div
              key={c.id}
              className={`flex items-center gap-2 rounded-xl p-3 hover:bg-surface ${c.id === chat.activeId ? "bg-surface" : ""}`}
            >
              <button
                className="min-w-0 flex-1 text-left"
                onClick={async () => {
                  await chat.openConversation(c.id);
                  setTab("chat");
                }}
              >
                <p className="truncate text-sm font-medium text-navy">{c.titulo}</p>
                <p className="text-xs text-navy/50">
                  {new Date(c.atualizadaEm).toLocaleDateString("pt-PT")}
                </p>
              </button>
              <button
                aria-label="Apagar conversa"
                onClick={() => chat.removeConversation(c.id)}
                className="grid size-8 place-items-center rounded-full text-navy/60 hover:bg-white hover:text-red-600"
              >
                <IconTrash size={18} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="min-h-0 flex-1 space-y-2 overflow-y-auto bg-surface p-3">
          {chat.messages.map((m) => (
            <div
              key={m.id}
              className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`rounded-2xl px-4 py-2 text-sm ${
                  m.rich ? "w-full" : "max-w-[85%]"
                } ${
                  m.role === "user"
                    ? "rounded-br-md bg-primary text-white"
                    : "rounded-bl-md border bg-white text-navy shadow-sm"
                }`}
              >
                <p className="whitespace-pre-wrap break-words">
                  {m.text || (chat.busy ? "A pensar..." : "")}
                </p>
                {m.rich && (
                  <RichMessage rich={m.rich} onNavigate={() => setOpen(false)} />
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      )}

      {chat.error && (
        <p className="px-4 py-1 text-xs text-red-600">{chat.error}</p>
      )}

      {tab === "chat" && (
        <div className="border-t">
          {isStudent && (
            <div className="px-3 pt-2">
              <div className="flex gap-2 overflow-x-auto pb-1">
                {CHIPS.map((c) => (
                  <button
                    key={c.kind}
                    type="button"
                    disabled={chat.busy}
                    onClick={() => handleChip(c.kind)}
                    className="shrink-0 rounded-full border border-primary/30 px-3 py-1 text-xs font-medium text-primary hover:bg-primary/10 disabled:opacity-40"
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              {text.trim() && (
                <p className="text-[11px] text-navy/50">
                  Em "Parceiros" e "Melhorar o meu perfil", o texto é usado como objetivo.
                </p>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={4000}
              placeholder="Pergunte ao Ingenium..."
              className="min-w-0 flex-1 rounded-full bg-surface px-4 py-2 text-base text-navy outline-none focus:ring-2 focus:ring-primary/30 md:text-sm"
            />
            {chat.streaming ? (
              <button
                type="button"
                aria-label="Parar resposta"
                onClick={chat.stop}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-navy text-white"
              >
                <IconPlayerStop size={20} />
              </button>
            ) : (
              <button
                type="submit"
                aria-label="Enviar"
                disabled={!text.trim() || chat.busy}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-white transition hover:brightness-110 disabled:opacity-40"
              >
                <IconSend size={20} />
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}