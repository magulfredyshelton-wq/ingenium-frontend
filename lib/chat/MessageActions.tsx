"use client";

import {
  IconArrowBackUp,
  IconInfoCircle,
  IconShare3,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import { getMessageInfo } from "@/lib/chat/api";
import { useChat } from "@/lib/chat/chatProvider";
import type {
  MessageInfo,
  ResponseMessage,
} from "@/lib/chat/types";
import { previewOf } from "@/lib/chat/preview";
import { ConversationAvatar } from "@/lib/chat/ConversationList";

function dateLabel(value: string | null) {
  return value
    ? new Date(value).toLocaleString("pt-PT")
    : "Ainda não";
}

export default function MessageActions({
  message,
  myId,
  onClose,
  onReply,
}: {
  message: ResponseMessage;
  myId: string | null;
  onClose: () => void;
  onReply: (message: ResponseMessage) => void;
}) {
  const {
    conversations,
    deleteMessage,
    forwardMessage,
  } = useChat();

  const [mode, setMode] = useState<
    "actions" | "delete" | "info" | "forward"
  >("actions");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [info, setInfo] = useState<MessageInfo | null>(null);
  const [shared, setShared] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ busy, onClose });

  useEffect(() => {
    stateRef.current = { busy, onClose };
  }, [busy, onClose]);

  useEffect(() => {
    const previous =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !stateRef.current.busy) {
        event.preventDefault();
        stateRef.current.onClose();
      }

      if (event.key !== "Tab") return;

      const elements = Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          "button:not(:disabled), input:not(:disabled), [tabindex='0']",
        ) ?? [],
      );

      if (!elements.length) {
        event.preventDefault();
        dialogRef.current?.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (
        event.shiftKey &&
        (document.activeElement === first ||
          document.activeElement === dialogRef.current)
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        document.activeElement === last
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKey);

    return () => {
      document.removeEventListener("keydown", handleKey);
      previous?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    dialogRef.current
      ?.querySelector<HTMLElement>(
        "button:not(:disabled), input:not(:disabled)",
      )
      ?.focus();
  }, [mode]);

  useEffect(() => {
    if (
      message.deletedAt &&
      (mode === "forward" || mode === "delete")
    ) {
      setMode("actions");
      setError("Esta mensagem foi apagada.");
    }
  }, [message.deletedAt, mode]);

  useEffect(() => {
    if (mode !== "info") return;

    let active = true;

    getMessageInfo(message.id)
      .then((result) => {
        if (active) setInfo(result);
      })
      .catch((failure) => {
        if (active) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Não foi possível consultar a mensagem.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, [
    mode,
    message.id,
    message.readAt,
    message.deletedAt,
  ]);

  async function remove() {
    setBusy(true);
    setError("");

    try {
      await deleteMessage(message.id);
      onClose();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível apagar a mensagem.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function share(recipientId: string) {
    setBusy(true);
    setError("");

    try {
      await forwardMessage(message.id, recipientId);
      setShared(true);
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Não foi possível partilhar a mensagem.",
      );
    } finally {
      setBusy(false);
    }
  }

  const title = {
    actions: "Mensagem",
    delete: "Apagar mensagem?",
    info: "Informações da mensagem",
    forward: "Partilhar mensagem",
  }[mode];

  const otherConversations = conversations.filter(
    (conversation) =>
      conversation.roomId !== message.roomId,
  );

  const recipients = otherConversations.filter(
    (conversation) =>
      conversation.otherUserName
        .toLocaleLowerCase("pt-PT")
        .includes(
          query.trim().toLocaleLowerCase("pt-PT"),
        ),
  );

  const actionClass =
    "flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm text-navy hover:bg-surface disabled:opacity-40";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="message-action-title"
        tabIndex={-1}
        className="max-h-[85svh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-4 shadow-xl outline-none"
      >
        <header className="mb-3 flex items-center justify-between gap-3">
          <h2
            id="message-action-title"
            className="font-semibold text-navy"
          >
            {title}
          </h2>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-9 w-9 place-items-center rounded-full text-navy hover:bg-surface disabled:opacity-40"
          >
            <IconX size={20} />
          </button>
        </header>

        <p className="mb-3 line-clamp-3 whitespace-pre-wrap break-words rounded-xl bg-surface p-3 text-sm text-navy/70">
          {previewOf(message)}
        </p>

        {mode === "actions" && (
          <div>
            {!message.deletedAt && (
              <button
                type="button"
                onClick={() => {
                  onReply(message);
                  onClose();
                }}
                className={actionClass}
              >
                <IconArrowBackUp size={20} />
                Responder
              </button>
            )}

            {!message.deletedAt &&
              message.type !== "CALL" && (
                <button
                  type="button"
                  onClick={() => setMode("forward")}
                  className={actionClass}
                >
                  <IconShare3 size={20} />
                  Partilhar noutra conversa
                </button>
              )}

            <button
              type="button"
              onClick={() => setMode("info")}
              className={actionClass}
            >
              <IconInfoCircle size={20} />
              Informações
            </button>

            {message.senderId === myId &&
              !message.deletedAt && (
                <button
                  type="button"
                  onClick={() => setMode("delete")}
                  className={`${actionClass} text-red-600`}
                >
                  <IconTrash size={20} />
                  Apagar para todos
                </button>
              )}
          </div>
        )}

        {mode === "delete" && (
          <div>
            <p className="mb-4 text-sm text-navy/70">
              Esta mensagem será substituída por
              “Mensagem apagada” para as duas pessoas.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onClose}
                className="rounded-full bg-surface px-4 py-2 text-sm text-navy disabled:opacity-40"
              >
                Cancelar
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={remove}
                className="rounded-full bg-red-600 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                {busy
                  ? "A apagar..."
                  : "Apagar para todos"}
              </button>
            </div>
          </div>
        )}

        {mode === "info" &&
          (info ? (
            <dl className="space-y-3 text-sm text-navy">
              <div>
                <dt className="font-semibold">Enviada</dt>
                <dd>{dateLabel(info.sentAt)}</dd>
              </div>

              <div>
                <dt className="font-semibold">Lida</dt>
                <dd>{dateLabel(info.readAt)}</dd>
              </div>

              {info.deletedAt && (
                <div>
                  <dt className="font-semibold">
                    Apagada
                  </dt>
                  <dd>{dateLabel(info.deletedAt)}</dd>
                </div>
              )}

              {info.forwarded && (
                <div>
                  <dt className="font-semibold">
                    Origem
                  </dt>
                  <dd>Mensagem partilhada</dd>
                </div>
              )}
            </dl>
          ) : (
            !error && (
              <p
                role="status"
                className="text-sm text-navy/60"
              >
                A consultar...
              </p>
            )
          ))}

        {mode === "forward" &&
          (shared ? (
            <div role="status" className="space-y-3">
              <p className="text-sm text-navy">
                Mensagem partilhada.
              </p>

              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-primary px-4 py-2 text-sm text-white"
              >
                Concluir
              </button>
            </div>
          ) : (
            <div>
              <input
                value={query}
                onChange={(event) =>
                  setQuery(event.target.value)
                }
                disabled={busy}
                aria-label="Procurar conversa por nome"
                placeholder="Procurar conversa por nome..."
                className="mb-3 w-full rounded-full bg-surface px-4 py-2 text-sm text-navy outline-none focus:ring-2 focus:ring-primary/30"
              />

              {recipients.length === 0 && (
                <p className="py-3 text-sm text-navy/60">
                  {otherConversations.length
                    ? "Nenhuma conversa encontrada."
                    : "Inicia outra conversa para poderes partilhar uma mensagem."}
                </p>
              )}

              <div className="space-y-1">
                {recipients.map((conversation) => (
                  <button
                    key={conversation.roomId}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      share(conversation.otherUserId)
                    }
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface disabled:opacity-40"
                  >
                    <ConversationAvatar
                      name={conversation.otherUserName}
                      url={
                        conversation.otherUserAvatarUrl
                      }
                    />

                    <span className="min-w-0 flex-1 truncate text-sm text-navy">
                      {conversation.otherUserName}
                    </span>

                    <IconShare3
                      size={18}
                      className="shrink-0 text-primary"
                    />
                  </button>
                ))}
              </div>

              {busy && (
                <p
                  role="status"
                  className="py-2 text-sm text-navy/60"
                >
                  A partilhar...
                </p>
              )}
            </div>
          ))}

        {error && (
          <p
            role="alert"
            className="mt-3 text-sm text-red-600"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}