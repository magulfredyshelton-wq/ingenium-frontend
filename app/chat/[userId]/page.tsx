"use client";

import {
  IconArrowLeft,
  IconCamera,
  IconCheck,
  IconChecks,
  IconDots,
  IconFile,
  IconMicrophone,
  IconMoodSmile,
  IconPaperclip,
  IconPhone,
  IconPhoto,
  IconPlayerStop,
  IconSend,
  IconVideo,
  IconX,
} from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useChat } from "@/lib/chat/chatProvider";
import { markChatRead } from "@/lib/notifications/api";
import { useNotifications } from "@/lib/notifications/NotificationsProvider";
import type {
  MessageReply,
  ResponseMessage,
} from "@/lib/chat/types";
import {
  callLabel,
  formatDuration,
  previewOf,
} from "@/lib/chat/preview";
import { useVoiceRecorder } from "@/lib/chat/useVoiceRecorder";
import { useChatActivity } from "@/lib/chat/useChatActivity";
import { ConversationAvatar } from "@/lib/chat/ConversationList";
import MessageActions from "@/lib/chat/MessageActions";
import { getProfile } from "@/lib/profile/api";
import AttachmentPreview from "@/lib/chat/AttachmentPreview";
import FileCard from "@/lib/chat/FileCard";
import VoiceNote from "@/lib/chat/VoiceNote";
import LiveWaveform from "@/lib/chat/LiveWaveform";
import Lightbox from "@/lib/ui/Lightbox";
import dynamic from "next/dynamic";

const EmojiPicker = dynamic(
  () => import("emoji-picker-react"),
  { ssr: false },
);

function replyPreview(reply: MessageReply) {
  if (reply.deleted) return "Mensagem apagada";

  if (reply.type === "CALL") {
    return reply.message?.trim().startsWith("{")
      ? callLabel(reply.message)
      : reply.message || "Chamada";
  }

  if (reply.message?.trim()) {
    return reply.message;
  }

  const label = {
    TEXT: "Mensagem",
    IMAGE: "Imagem",
    AUDIO: "Mensagem de voz",
    FILE: "Ficheiro",
  }[reply.type];

  return reply.attachmentName
    ? `${label} · ${reply.attachmentName}`
    : label;
}

function replyOf(message: ResponseMessage): MessageReply {
  return {
    id: message.id,
    senderId: message.senderId,
    message: message.message,
    type: message.type,
    attachmentName: message.attachment?.name ?? null,
    deleted: !!message.deletedAt,
  };
}

function MessageBody({
  m,
  mine,
  onOpenImage,
}: {
  m: ResponseMessage;
  mine: boolean;
  onOpenImage: (url: string) => void;
}) {
  if (m.deletedAt) {
    return (
      <p className="italic opacity-70">
        Mensagem apagada
      </p>
    );
  }

  const attachment = m.attachment;

  if (m.type === "CALL" || !attachment) {
    return (
      <p className="whitespace-pre-wrap break-words">
        {previewOf(m)}
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {m.type === "IMAGE" && (
        <button
          type="button"
          onClick={() => onOpenImage(attachment.url)}
          aria-label="Ver imagem"
          className="block overflow-hidden rounded-lg active:!scale-100"
        >
          <img
            src={attachment.url}
            alt={attachment.name}
            loading="lazy"
            className="max-h-72 w-full max-w-xs cursor-zoom-in object-cover hover:scale-[1.02]"
          />
        </button>
      )}

      {m.type === "AUDIO" && (
        <VoiceNote src={attachment.url} mine={mine} />
      )}

      {m.type === "FILE" && (
        <FileCard
          name={attachment.name}
          sizeBytes={attachment.sizeBytes}
          href={attachment.url}
          mine={mine}
        />
      )}

      {m.message?.trim() && (
        <p className="whitespace-pre-wrap break-words">
          {m.message}
        </p>
      )}
    </div>
  );
}

export default function ChatRoomPage() {
  const { userId } = useParams<{ userId: string }>();

  return (
    <ChatRoom
      key={userId}
      userId={userId}
    />
  );
}

function ChatRoom({
  userId,
}: {
  userId: string;
}) {
  const {
    myId,
    connected,
    conversations,
    messagesFor,
    loadHistory,
    sendMessage,
    sendFile,
    startCall,
    callBusy,
    activityFor,
    markRead,
  } = useChat();

  const {
    refreshUnread,
    pushTick,
  } = useNotifications();

  const [text, setText] = useState("");
  const [showEmoji, setShowEmoji] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [historyAttempt, setHistoryAttempt] = useState(0);

  const [replyTo, setReplyTo] = useState<MessageReply | null>(null);
  const [selectedMessageId, setSelectedMessageId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [profile, setProfile] = useState<{
    name: string;
    avatarUrl: string | null;
  } | null>(null);

  const [pending, setPending] = useState<File | null>(null);
  const [pendingSeconds, setPendingSeconds] = useState<number | undefined>();
  const [zoom, setZoom] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const messageElements = useRef(
    new Map<string, HTMLDivElement>(),
  );

  const formRef = useRef<HTMLFormElement>(null);
  const [multiline, setMultiline] = useState(false);
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const docRef = useRef<HTMLInputElement>(null);

  const recorder = useVoiceRecorder((file, seconds) => {
    setPending(file);
    setPendingSeconds(seconds);
  });

  const { typing, stop } = useChatActivity(
    userId,
    recorder.recording,
  );

  const messages = messagesFor(userId);

  const conversation = conversations.find(
    (c) => c.otherUserId === userId,
  );

  const otherName =
    conversation?.otherUserName ??
    profile?.name ??
    "Nova conversa";

  const avatarUrl =
    conversation?.otherUserAvatarUrl ??
    profile?.avatarUrl;

  const roomId = conversation?.roomId;
  const activity = activityFor(userId);

  // todas as fotos da conversa: no visualizador dá para passar de uma para a outra
  const chatImages = messages
    .filter((m) => m.type === "IMAGE" && !m.deletedAt && m.attachment)
    .map((m) => m.attachment!.url);

  const selectedMessage = messages.find(
    (message) => message.id === selectedMessageId,
  );

  const unreadIds = messages
    .filter(
      (message) =>
        message.senderId !== myId &&
        !message.readAt &&
        !message.deletedAt,
    )
    .map((message) => message.id)
    .join(",");

  useEffect(() => {
    function readVisibleConversation() {
      if (
        document.visibilityState !== "visible" ||
        !document.hasFocus()
      ) {
        return;
      }

      markChatRead(userId)
        .then(refreshUnread)
        .catch(() => {});

      if (unreadIds) {
        void markRead(
          userId,
          unreadIds.split(","),
        ).catch(() => {});
      }
    }

    readVisibleConversation();

    document.addEventListener(
      "visibilitychange",
      readVisibleConversation,
    );

    window.addEventListener(
      "focus",
      readVisibleConversation,
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        readVisibleConversation,
      );

      window.removeEventListener(
        "focus",
        readVisibleConversation,
      );
    };
  }, [
    userId,
    unreadIds,
    pushTick,
    refreshUnread,
    markRead,
    connected,
  ]);

  useEffect(() => {
    if (
      replyTo &&
      messages.some(
        (message) =>
          message.id === replyTo.id &&
          message.deletedAt,
      )
    ) {
      setReplyTo(null);

      setError(
        "A mensagem selecionada para responder foi apagada.",
      );
    }
  }, [replyTo, messages]);

  useEffect(() => {
    let active = true;

    getProfile(userId)
      .then((result) => {
        if (active) {
          setProfile({
            name: result.name,
            avatarUrl: result.avatarKey,
          });
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [userId]);

  useEffect(() => {
    let active = true;
    setHistoryError("");

    loadHistory(userId).catch(() => {
      if (active) {
        setHistoryError(
          "Não foi possível carregar as mensagens anteriores.",
        );
      }
    });

    return () => {
      active = false;
    };
  }, [
    userId,
    loadHistory,
    historyAttempt,
    connected,
  ]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [
    messages.length,
    showEmoji,
    showAttach,
  ]);

  // a caixa de texto cresce com o texto (até ~6 linhas, depois faz scroll)
  useLayoutEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
    setMultiline(el.scrollHeight > 36);
  }, [text]);

  useEffect(() => {
    if (!highlightedId) return;

    const timer = setTimeout(
      () => setHighlightedId(null),
      1800,
    );

    return () => clearTimeout(timer);
  }, [highlightedId]);

  function clearPending() {
    setPending(null);
    setPendingSeconds(undefined);
  }

  function clearAfterSend() {
    clearPending();
    setText("");
    setReplyTo(null);
    setShowEmoji(false);
    setShowAttach(false);
    stop();
  }

  async function handleSend(
    event: React.SyntheticEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (
      sending ||
      recorder.recording ||
      (!pending && !text.trim())
    ) {
      return;
    }

    setError("");

    if (!pending) {
      if (
        sendMessage(
          userId,
          text,
          replyTo?.id,
        )
      ) {
        clearAfterSend();
      } else {
        setError(
          "Sem ligação ao servidor. A mensagem ficou guardada para tentares novamente.",
        );
      }

      return;
    }

    setSending(true);

    try {
      await sendFile(
        userId,
        pending,
        pendingSeconds,
        text,
        replyTo?.id,
      );

      clearAfterSend();
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Erro ao enviar o ficheiro.",
      );
    } finally {
      setSending(false);
    }
  }

  function handleFile(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    stop();
    setShowAttach(false);
    setError("");
    setPendingSeconds(undefined);
    setPending(file);
  }

  function selectReply(message: ResponseMessage) {
    if (message.deletedAt) return;

    setReplyTo(replyOf(message));
    setShowEmoji(false);
    setShowAttach(false);

    window.requestAnimationFrame(() =>
      inputRef.current?.focus(),
    );
  }

  function jumpTo(messageId: string) {
    const element = messageElements.current.get(messageId);
    if (!element) return;

    element.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    element.focus({ preventScroll: true });
    setHighlightedId(messageId);
  }

  return (
    <div className="flex h-full w-full flex-col bg-surface">
      <header className="flex shrink-0 items-center gap-3 border-b bg-white p-3">
        <Link
          href="/chat"
          aria-label="Voltar às conversas"
          className="md:hidden"
        >
          <IconArrowLeft
            size={22}
            className="text-navy"
          />
        </Link>

        <Link
          href={`/profile/${userId}`}
          title="Ver perfil"
          className="flex min-w-0 items-center gap-3"
        >
          <ConversationAvatar
            name={otherName}
            url={avatarUrl}
          />

          <span className="min-w-0">
            <span className="block truncate font-semibold text-navy">
              {otherName}
            </span>

            <span
              aria-live="polite"
              className="block min-h-4 text-xs text-primary"
            >
              {activity === "RECORDING"
                ? "A gravar áudio..."
                : activity === "TYPING"
                  ? "A escrever..."
                  : ""}
            </span>
          </span>
        </Link>

        <div className="ml-auto flex items-center gap-1 text-navy">
          <button
            type="button"
            aria-label="Chamada de voz"
            disabled={
              !roomId ||
              callBusy ||
              !connected
            }
            onClick={() =>
              roomId &&
              startCall(roomId, otherName, false)
            }
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface disabled:opacity-40"
          >
            <IconPhone size={22} />
          </button>

          <button
            type="button"
            aria-label="Chamada de vídeo"
            disabled={
              !roomId ||
              callBusy ||
              !connected
            }
            onClick={() =>
              roomId &&
              startCall(roomId, otherName, true)
            }
            className="grid h-10 w-10 place-items-center rounded-full hover:bg-surface disabled:opacity-40"
          >
            <IconVideo size={22} />
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        {historyError && (
          <p
            role="alert"
            className="rounded-lg bg-white p-3 text-sm text-red-600"
          >
            {historyError}{" "}

            <button
              type="button"
              onClick={() =>
                setHistoryAttempt((value) => value + 1)
              }
              className="underline"
            >
              Tentar novamente
            </button>
          </p>
        )}

        {messages.map((message) => {
          const mine = message.senderId === myId;
          const reply = message.replyTo;

          const canJump =
            !!reply &&
            messages.some(
              (item) => item.id === reply.id,
            );

          return (
            <div
              key={message.id}
              className={`flex ${
                mine
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`flex max-w-[90%] items-end gap-1 ${
                  mine ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  ref={(element) => {
                    if (element) {
                      messageElements.current.set(
                        message.id,
                        element,
                      );
                    } else {
                      messageElements.current.delete(
                        message.id,
                      );
                    }
                  }}
                  tabIndex={-1}
                  className={`min-w-0 rounded-2xl px-4 py-2 outline-none ${
                    mine
                      ? "rounded-br-md bg-primary text-white"
                      : "rounded-bl-md border bg-white text-navy shadow-sm"
                  } ${
                    highlightedId === message.id
                      ? "ring-2 ring-primary ring-offset-2"
                      : ""
                  }`}
                >
                  {message.forwarded &&
                    !message.deletedAt && (
                      <p className="mb-1 text-[11px] italic opacity-70">
                        Partilhada
                      </p>
                    )}

                  {reply && (
                    <button
                      type="button"
                      disabled={!canJump}
                      onClick={() => jumpTo(reply.id)}
                      aria-label={
                        canJump
                          ? "Ir para a mensagem respondida"
                          : "Mensagem respondida fora do histórico carregado"
                      }
                      title={
                        canJump
                          ? "Ir para a mensagem"
                          : "A mensagem original não está no histórico carregado"
                      }
                      className={`mb-2 block w-full rounded-lg border-l-2 px-3 py-2 text-left text-xs disabled:cursor-default ${
                        mine
                          ? "border-white/70 bg-white/15"
                          : "border-primary bg-primary/10"
                      }`}
                    >
                      <span className="mb-1 block font-semibold">
                        {reply.senderId === myId
                          ? "Tu"
                          : otherName}
                      </span>

                      <span className="line-clamp-2 whitespace-pre-wrap break-words">
                        {replyPreview(reply)}
                      </span>
                    </button>
                  )}

                  <MessageBody m={message} mine={mine} onOpenImage={setZoom} />

                  <p
                    className={`mt-1 flex items-center justify-end gap-1 text-[11px] ${
                      mine
                        ? "text-white/70"
                        : "text-navy/50"
                    }`}
                  >
                    {new Date(
                      message.sentAt,
                    ).toLocaleTimeString("pt-PT", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}

                    {mine && !message.deletedAt && (
                      <span
                        aria-label={
                          message.readAt
                            ? "Lida"
                            : "Enviada"
                        }
                        title={
                          message.readAt
                            ? `Lida em ${new Date(
                                message.readAt,
                              ).toLocaleString("pt-PT")}`
                            : "Enviada"
                        }
                      >
                        {message.readAt ? (
                          <IconChecks
                            size={15}
                            className="text-cyan-200"
                          />
                        ) : (
                          <IconCheck size={15} />
                        )}
                      </span>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={sending}
                  onClick={() =>
                    setSelectedMessageId(message.id)
                  }
                  aria-label={`Ações da mensagem: ${previewOf(
                    message,
                  ).slice(0, 60)}`}
                  title="Ações da mensagem"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-navy/50 hover:bg-white hover:text-primary focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40"
                >
                  <IconDots size={19} />
                </button>
              </div>
            </div>
          );
        })}

        <div ref={bottomRef} />
      </div>

      {showEmoji && (
        <div className="border-t bg-white">
          <EmojiPicker
            width="100%"
            height={300}
            skinTonesDisabled
            searchPlaceholder="Procurar..."
            previewConfig={{ showPreview: false }}
            style={{
              border: "none",
              borderRadius: 0,
            }}
            onEmojiClick={(emoji) => {
              setText((value) =>
                value.length + emoji.emoji.length <= 1000
                  ? value + emoji.emoji
                  : value,
              );

              typing();
            }}
          />
        </div>
      )}

      {showAttach && (
        <div className="flex gap-2 border-t bg-white p-3">
          <button
            type="button"
            disabled={sending || recorder.recording}
            onClick={() => cameraRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-navy disabled:opacity-40"
          >
            <IconCamera size={20} />
            Câmara
          </button>

          <button
            type="button"
            disabled={sending || recorder.recording}
            onClick={() => galleryRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-navy disabled:opacity-40"
          >
            <IconPhoto size={20} />
            Galeria
          </button>

          <button
            type="button"
            disabled={sending || recorder.recording}
            onClick={() => docRef.current?.click()}
            className="flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-sm text-navy disabled:opacity-40"
          >
            <IconFile size={20} />
            Documento
          </button>
        </div>
      )}

      {recorder.recording && (
        <div className="flex items-center gap-3 border-t bg-white p-3">
          <span className="size-3 animate-pulse rounded-full bg-red-500" />

          <span className="w-12 shrink-0 text-sm tabular-nums text-navy">
            {formatDuration(recorder.seconds)}
          </span>

          <LiveWaveform stream={recorder.stream} className="min-w-0 flex-1" />

          <button
            type="button"
            aria-label="Cancelar gravação"
            onClick={recorder.cancel}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface"
          >
            <IconX size={18} />
          </button>

          <button
            type="button"
            aria-label="Parar gravação"
            onClick={recorder.stop}
            className="grid h-9 w-9 place-items-center rounded-full bg-primary text-white"
          >
            <IconPlayerStop size={18} />
          </button>
        </div>
      )}

      {pending && (
        <AttachmentPreview
          file={pending}
          seconds={pendingSeconds}
          caption={text}
          onCaption={setText}
          sending={sending}
          onCancel={clearPending}
          onSubmit={handleSend}
        />
      )}

      {zoom && (
        <Lightbox
          images={chatImages}
          startIndex={Math.max(0, chatImages.indexOf(zoom))}
          author={{ name: otherName, avatarUrl }}
          onClose={() => setZoom(null)}
        />
      )}

      {replyTo && (
        <div className="flex items-center gap-3 border-t bg-white px-4 py-3">
          <div className="min-w-0 flex-1 border-l-2 border-primary pl-3">
            <p className="text-xs font-semibold text-primary">
              A responder a{" "}
              {replyTo.senderId === myId
                ? "ti"
                : otherName}
            </p>

            <p className="line-clamp-2 whitespace-pre-wrap break-words text-sm text-navy/70">
              {replyPreview(replyTo)}
            </p>
          </div>

          <button
            type="button"
            disabled={sending}
            aria-label="Cancelar resposta"
            onClick={() => setReplyTo(null)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-navy hover:bg-surface disabled:opacity-40"
          >
            <IconX size={18} />
          </button>
        </div>
      )}

      {(sending ||
        error ||
        recorder.error ||
        !connected) && (
        <p
          role={
            error || recorder.error
              ? "alert"
              : "status"
          }
          className={`px-4 py-1 text-xs ${
            error || recorder.error
              ? "text-red-600"
              : "text-navy/60"
          }`}
        >
          {error ||
            recorder.error ||
            (sending
              ? "A enviar..."
              : "A ligar ao servidor...")}
        </p>
      )}

      <input
        ref={cameraRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        hidden
        onChange={handleFile}
      />

      <input
        ref={galleryRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={handleFile}
      />

      <input
        ref={docRef}
        type="file"
        accept=".pdf,.docx,.xlsx,.pptx,.txt"
        hidden
        onChange={handleFile}
      />

      <form
        ref={formRef}
        onSubmit={handleSend}
        className="flex shrink-0 items-end gap-2 border-t bg-white p-3 pb-6 md:pb-3"
      >
        <div
          className={`flex min-w-0 flex-1 items-end gap-2 bg-surface px-4 py-2 text-gray-400 focus-within:ring-2 focus-within:ring-primary/30 ${
            multiline ? "rounded-3xl" : "rounded-full"
          }`}
          style={{ transition: "border-radius .2s ease" }}
        >
          <textarea
            ref={inputRef}
            value={text}
            rows={1}
            maxLength={1000}
            disabled={sending || recorder.recording}
            aria-label={
              pending
                ? "Legenda do anexo"
                : "Mensagem"
            }
            onChange={(event) => {
              setText(event.target.value);

              if (event.target.value.trim()) {
                typing();
              } else {
                stop();
              }
            }}
            onKeyDown={(event) => {
              // computador: Enter envia, Shift+Enter muda de linha.
              // telemóvel (teclado no ecrã): Enter muda de linha e envia-se com o botão.
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing &&
                window.matchMedia("(pointer: fine)").matches
              ) {
                event.preventDefault();
                formRef.current?.requestSubmit();
              }
            }}
            onBlur={stop}
            onFocus={() => {
              setShowEmoji(false);
              setShowAttach(false);
            }}
            placeholder={
              pending
                ? "Adicionar legenda..."
                : "Escreva uma mensagem..."
            }
            className="max-h-40 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent py-0.5 text-base leading-6 text-navy outline-none md:text-sm md:leading-6"
          />

          <button
            type="button"
            aria-label="Gravar mensagem de voz"
            disabled={
              sending ||
              recorder.recording ||
              !!pending ||
              !connected
            }
            onClick={recorder.start}
            className="pb-0.5 hover:text-primary disabled:opacity-40"
          >
            <IconMicrophone size={20} />
          </button>

          <button
            type="button"
            aria-label="Anexar ficheiro"
            disabled={sending || recorder.recording}
            className="pb-0.5 hover:text-primary disabled:opacity-40"
            onClick={() => {
              setShowAttach((value) => !value);
              setShowEmoji(false);
            }}
          >
            <IconPaperclip size={20} />
          </button>

          <button
            type="button"
            aria-label="Emojis"
            disabled={sending || recorder.recording}
            className="pb-0.5 hover:text-primary disabled:opacity-40"
            onClick={() => {
              setShowEmoji((value) => !value);
              setShowAttach(false);
            }}
          >
            <IconMoodSmile size={20} />
          </button>
        </div>

        <button
          type="submit"
          disabled={
            !connected ||
            sending ||
            recorder.recording ||
            (!text.trim() && !pending)
          }
          aria-label="Enviar"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-white transition hover:brightness-110 disabled:opacity-40"
        >
          <IconSend size={20} />
        </button>
      </form>

      {selectedMessage && (
        <MessageActions
          key={selectedMessage.id}
          message={selectedMessage}
          myId={myId}
          onClose={() => setSelectedMessageId(null)}
          onReply={selectReply}
        />
      )}
    </div>
  );
}