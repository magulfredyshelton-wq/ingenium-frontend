"use client";

import { IconPlayerPauseFilled, IconPlayerPlayFilled } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatDuration } from "./preview";

const BARS = 36;

/** Barras "falsas" mas estáveis (sempre iguais para o mesmo áudio) quando não dá para ler o som. */
function fallbackPeaks(seed: string): number[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return Array.from({ length: BARS }, (_, i) => {
    h = (h * 1103515245 + 12345 + i) >>> 0;
    return 0.25 + ((h % 1000) / 1000) * 0.75;
  });
}

/** Lê o áudio e calcula a "onda" verdadeira (picos de volume). */
async function realPeaks(src: string): Promise<number[] | null> {
  // Só lê o som de ficheiros locais (blob:, pré-visualização) ou do próprio site.
  // Os áudios do bucket privado não têm CORS para o browser os ler: aí usamos as barras de reserva
  // (tocar o áudio funciona na mesma, porque o <audio> não precisa de CORS).
  const sameOrigin =
    src.startsWith("blob:") ||
    src.startsWith("data:") ||
    src.startsWith("/") ||
    src.startsWith(window.location.origin);
  if (!sameOrigin) return null;

  try {
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const response = await fetch(src);
    if (!response.ok) return null;
    const ctx = new AudioCtx();
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    void ctx.close();

    const data = buffer.getChannelData(0);
    const block = Math.floor(data.length / BARS) || 1;
    const peaks: number[] = [];
    for (let i = 0; i < BARS; i++) {
      let max = 0;
      for (let j = i * block; j < (i + 1) * block && j < data.length; j++) {
        max = Math.max(max, Math.abs(data[j]));
      }
      peaks.push(max);
    }
    const top = Math.max(...peaks, 0.01);
    return peaks.map((p) => Math.max(0.12, p / top));
  } catch {
    return null; // CORS ou formato não suportado: usa as barras de reserva
  }
}

/**
 * Leitor de mensagem de voz ao estilo WhatsApp:
 * play/pausa, onda com o progresso a encher, tocar na onda para saltar, velocidade 1x/1.5x/2x.
 */
export default function VoiceNote({
  src,
  mine = false,
  durationHint,
  dark = false,
}: {
  src: string;
  mine?: boolean;
  durationHint?: number;
  /** fundo escuro (pré-visualização em ecrã inteiro) */
  dark?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationHint ?? 0);
  const [rate, setRate] = useState(1);
  const fallback = useMemo(() => fallbackPeaks(src), [src]);
  const [peaks, setPeaks] = useState<number[]>(fallback);

  useEffect(() => {
    let active = true;
    setPeaks(fallback);
    void realPeaks(src).then((p) => {
      if (active && p) setPeaks(p);
    });
    return () => {
      active = false;
    };
  }, [src, fallback]);

  function toggle() {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) void audio.play();
    else audio.pause();
  }

  function seek(event: React.MouseEvent<HTMLDivElement>) {
    const audio = audioRef.current;
    if (!audio || !duration) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
    audio.currentTime = ratio * duration;
    setCurrent(audio.currentTime);
  }

  function nextRate() {
    const next = rate === 1 ? 1.5 : rate === 1.5 ? 2 : 1;
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  const progress = duration ? current / duration : 0;
  const played = dark ? "bg-white" : mine ? "bg-white" : "bg-primary";
  const rest = dark ? "bg-white/35" : mine ? "bg-white/40" : "bg-navy/20";
  const button = dark
    ? "bg-white text-navy"
    : mine
      ? "bg-white text-primary"
      : "bg-primary text-white";

  return (
    <div className="flex w-64 max-w-full items-center gap-3">
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
      />

      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? "Pausar" : "Ouvir"}
        className={`grid size-10 shrink-0 place-items-center rounded-full ${button}`}
      >
        {playing ? <IconPlayerPauseFilled size={18} /> : <IconPlayerPlayFilled size={18} />}
      </button>

      <div className="min-w-0 flex-1">
        <div
          role="slider"
          aria-label="Posição do áudio"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(current)}
          tabIndex={0}
          onClick={seek}
          className="flex h-8 cursor-pointer items-center gap-[2px]"
        >
          {peaks.map((p, i) => (
            <span
              key={i}
              className={`w-[3px] flex-1 rounded-full transition-colors duration-150 ${
                i / peaks.length < progress ? played : rest
              }`}
              style={{ height: `${Math.round(p * 100)}%` }}
            />
          ))}
        </div>
        <div
          className={`mt-0.5 flex justify-between text-[11px] ${
            dark || mine ? "text-white/80" : "text-navy/60"
          }`}
        >
          <span>{formatDuration(Math.floor(playing || current ? current : duration))}</span>
          <button type="button" onClick={nextRate} className="font-semibold">
            {rate}x
          </button>
        </div>
      </div>
    </div>
  );
}