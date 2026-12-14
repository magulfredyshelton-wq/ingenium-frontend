"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MAX_SECONDS = 300; // limite do backend

function pickMime(): string | undefined {
  const options = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return options.find((t) => MediaRecorder.isTypeSupported(t));
}

function extensionOf(mime: string) {
  if (mime.includes("webm")) return "webm";
  if (mime.includes("mp4")) return "m4a";
  if (mime.includes("ogg")) return "ogg";
  return "audio";
}

export function useVoiceRecorder(
  onFinish: (file: File, seconds: number) => void,
) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  /** som do microfone enquanto grava (para a animação das frequências) */
  const [stream, setStream] = useState<MediaStream | null>(null);

  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);

  const release = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    recorderRef.current = null;
    setStream(null);
    setRecording(false);
  }, []);

  const start = useCallback(async () => {
    setError("");
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("O microfone só funciona em HTTPS ou em localhost.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setStream(stream);

      const mime = pickMime();
      const recorder = new MediaRecorder(
        stream,
        mime ? { mimeType: mime } : undefined,
      );
      const chunks: Blob[] = [];
      const startedAt = Date.now();
      cancelledRef.current = false;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || mime || "audio/webm";
        const secs = Math.min(
          MAX_SECONDS,
          Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
        );
        const cancelled = cancelledRef.current;
        release();
        if (cancelled || chunks.length === 0) return;
        const file = new File(chunks, `audio.${extensionOf(type)}`, { type });
        onFinishRef.current(file, secs);
      };

      recorder.start();
      recorderRef.current = recorder;
      setSeconds(0);
      setRecording(true);

      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setSeconds(elapsed);
        if (elapsed >= MAX_SECONDS && recorder.state === "recording") {
          recorder.stop();
        }
      }, 500);
    } catch (err) {
      release();
      setError(
        err instanceof DOMException && err.name === "NotAllowedError"
          ? "Permita o acesso ao microfone no browser."
          : "Não foi possível iniciar a gravação.",
      );
    }
  }, [release]);

  const stop = useCallback(() => {
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
  }, []);

  // se sair da página a meio da gravação, liberta o microfone
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return { recording, seconds, error, stream, start, stop, cancel };
}