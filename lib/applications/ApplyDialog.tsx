"use client";

import { IconAlertTriangle, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { applyToJob, errorMessage, getJobFit, type JobFit } from "./api";

function scoreColor(score: number, min: number) {
  if (score >= 70) return "bg-green-500";
  if (score >= min) return "bg-amber-400";
  return "bg-red-500";
}

/**
 * Antes de se candidatar o estudante vê a compatibilidade com a vaga
 * (tags em comum / da mesma área / em falta) e o que o impede, e tem de
 * escrever uma mensagem de motivação. O backend volta a validar tudo.
 */
export default function ApplyDialog({
  postId,
  onClose,
  onApplied,
}: {
  postId: string;
  onClose: () => void;
  onApplied: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [fit, setFit] = useState<JobFit | null>(null);
  const [loadError, setLoadError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [barWidth, setBarWidth] = useState(0);

  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open) el.showModal();

    getJobFit(postId)
      .then((f) => {
        setFit(f);
        // a barra enche depois de aparecer (transição)
        requestAnimationFrame(() => setBarWidth(f.score));
      })
      .catch((err) =>
        setLoadError(errorMessage(err, "Não foi possível avaliar a vaga.")),
      );
  }, [postId]);

  const length = message.trim().length;
  const messageOk = fit ? length >= fit.minMessage && length <= fit.maxMessage : false;

  async function send() {
    if (!fit || !fit.canApply || !messageOk || sending) return;
    setSending(true);
    setError("");
    try {
      await applyToJob(postId, message.trim());
      onApplied();
      dialog.current?.close();
    } catch (err) {
      setError(errorMessage(err, "Não foi possível enviar a candidatura."));
      setSending(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onCancel={(e) => sending && e.preventDefault()}
      className="m-auto w-[calc(100%_-_2rem)] max-w-md rounded-2xl bg-white p-5 text-navy shadow-xl backdrop:bg-black/40"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Candidatar-me</h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          disabled={sending}
          aria-label="Fechar"
          className="rounded-full p-2 hover:bg-surface disabled:opacity-40"
        >
          <IconX size={20} />
        </button>
      </div>

      {!fit && !loadError && (
        <div className="mt-4 space-y-3">
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-20 w-full" />
        </div>
      )}

      {loadError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {loadError}
        </p>
      )}

      {fit && (
        <div className="mt-4 space-y-4">
          <div>
            <div className="flex items-baseline justify-between text-sm">
              <span className="font-medium">Compatibilidade</span>
              <span className="font-semibold">{fit.score}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface">
              <div
                className={`h-full rounded-full transition-[width] duration-700 ease-out ${scoreColor(fit.score, fit.minScore)}`}
                style={{ width: `${barWidth}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-navy/50">
              Mínimo para te candidatares: {fit.minScore}%
            </p>
          </div>

          <div className="space-y-1.5 text-xs">
            {fit.commonTags.length > 0 && (
              <p>
                <b className="text-green-700">Tens:</b>{" "}
                {fit.commonTags.map((t) => `#${t}`).join(" ")}
              </p>
            )}
            {fit.relatedTags.length > 0 && (
              <p>
                <b className="text-amber-700">Da tua área:</b>{" "}
                {fit.relatedTags.map((t) => `#${t}`).join(" ")}
              </p>
            )}
            {fit.missingTags.length > 0 && (
              <p>
                <b className="text-red-600">Faltam-te:</b>{" "}
                {fit.missingTags.map((t) => `#${t}`).join(" ")}
              </p>
            )}
          </div>

          {fit.issues.length > 0 && (
            <ul role="alert" className="space-y-1.5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {fit.issues.map((issue) => (
                <li key={issue} className="flex gap-2">
                  <IconAlertTriangle size={16} className="mt-0.5 shrink-0" />
                  {issue}
                </li>
              ))}
              <li className="pt-1">
                <Link href="/profile" className="font-semibold underline">
                  Completar o meu perfil
                </Link>
              </li>
            </ul>
          )}

          {fit.canApply && (
            <div>
              <label htmlFor="apply-msg" className="text-sm font-medium">
                Porque és a pessoa certa para esta vaga?
              </label>
              <textarea
                id="apply-msg"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={fit.maxMessage}
                rows={5}
                disabled={sending}
                placeholder="Fala da tua experiência, projetos e do que te motiva nesta vaga."
                className="mt-1 w-full resize-none rounded-xl bg-surface p-3 text-sm outline-none"
              />
              <p
                className={`text-right text-xs ${
                  messageOk ? "text-green-700" : "text-navy/50"
                }`}
              >
                {length < fit.minMessage
                  ? `Faltam ${fit.minMessage - length} caracteres`
                  : `${length}/${fit.maxMessage}`}
              </p>
            </div>
          )}

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={send}
            disabled={!fit.canApply || !messageOk || sending}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:opacity-40"
          >
            {fit.alreadyApplied
              ? "Já te candidataste"
              : sending
                ? "A enviar..."
                : "Enviar candidatura"}
          </button>
        </div>
      )}
    </dialog>
  );
}