"use client";

import { IconSend, IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import FileCard, { extensionOf, formatSize, kindOf } from "./FileCard";
import VoiceNote from "./VoiceNote";

/**
 * Pré-visualização em ecrã inteiro antes de enviar (como no WhatsApp):
 * imagem grande, PDF aberto, texto com as primeiras linhas, outros documentos em cartão,
 * áudio com leitor de onda. Em baixo, legenda + botão de enviar.
 */
export default function AttachmentPreview({
  file,
  seconds,
  caption,
  onCaption,
  sending,
  onCancel,
  onSubmit,
}: {
  file: File;
  seconds?: number;
  caption: string;
  onCaption: (value: string) => void;
  sending: boolean;
  onCancel: () => void;
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  const [textSample, setTextSample] = useState<string | null>(null);
  const captionRef = useRef<HTMLInputElement>(null);

  const isImage = file.type.startsWith("image/");
  const isAudio = file.type.startsWith("audio/");
  const ext = extensionOf(file.name);
  const isPdf = ext === "pdf" || file.type === "application/pdf";
  const isText = ext === "txt" || file.type.startsWith("text/");

  useEffect(() => {
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  useEffect(() => {
    if (!isText) {
      setTextSample(null);
      return;
    }
    void file
      .slice(0, 3000)
      .text()
      .then(setTextSample)
      .catch(() => setTextSample(null));
  }, [file, isText]);

  useEffect(() => {
    if (!isAudio) captionRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sending) onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAudio, onCancel, sending]);

  return (
    <div className="fade-in fixed inset-0 z-[65] flex flex-col bg-[#0b1220] text-white">
      <header className="flex items-center gap-3 px-3 py-3">
        <button
          type="button"
          onClick={onCancel}
          disabled={sending}
          aria-label="Cancelar"
          className="grid size-10 place-items-center rounded-full hover:bg-white/10 disabled:opacity-40"
        >
          <IconX size={24} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">
            {isAudio ? "Mensagem de voz" : file.name}
          </p>
          <p className="text-xs text-white/60">
            {formatSize(file.size)}
            {!isImage && !isAudio ? ` · ${kindOf(file.name).label}` : ""}
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden p-4">
        {isImage && url && (
          <img
            src={url}
            alt=""
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
            style={{ animation: "ing-pop .25s cubic-bezier(.2,.8,.2,1)" }}
          />
        )}

        {isAudio && url && (
          <div className="rounded-3xl bg-white/10 p-6 shadow-2xl">
            <VoiceNote src={url} durationHint={seconds} dark />
            <p className="mt-4 text-center text-xs text-white/60">
              Ouve antes de enviar. Se não gostares, cancela e grava de novo.
            </p>
          </div>
        )}

        {isPdf && url && (
          <iframe
            src={`${url}#toolbar=0&view=FitH`}
            title={file.name}
            className="h-full w-full max-w-3xl rounded-lg bg-white"
          />
        )}

        {isText && textSample !== null && (
          <pre className="h-full w-full max-w-2xl overflow-auto whitespace-pre-wrap rounded-lg bg-white p-4 text-sm text-navy">
            {textSample}
            {file.size > 3000 && "\n…"}
          </pre>
        )}

        {!isImage && !isAudio && !isPdf && !isText && (
          <div className="flex flex-col items-center gap-4 text-navy">
            <div className="rounded-2xl bg-white p-4 shadow-2xl">
              <FileCard name={file.name} sizeBytes={file.size} />
            </div>
            <p className="text-xs text-white/60">Sem pré-visualização para este tipo de ficheiro.</p>
          </div>
        )}
      </div>

      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2"
      >
        {!isAudio ? (
          <input
            ref={captionRef}
            value={caption}
            onChange={(e) => onCaption(e.target.value)}
            maxLength={1000}
            disabled={sending}
            placeholder="Adicionar uma legenda..."
            className="h-12 min-w-0 flex-1 rounded-full bg-white/10 px-5 text-sm text-white placeholder:text-white/50 outline-none focus:bg-white/15"
          />
        ) : (
          <span className="flex-1" />
        )}
        <button
          type="submit"
          disabled={sending}
          aria-label="Enviar"
          className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white shadow-lg disabled:opacity-50"
        >
          {sending ? (
            <span className="size-5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          ) : (
            <IconSend size={22} />
          )}
        </button>
      </form>
    </div>
  );
}