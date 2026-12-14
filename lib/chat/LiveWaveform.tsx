"use client";

import { useEffect, useRef } from "react";

/**
 * Animação da gravação: barras que seguem as frequências da voz em tempo real
 * (AnalyserNode do Web Audio a ler o microfone). Desenha num <canvas>, sem re-renders do React.
 */
export default function LiveWaveform({
  stream,
  bars = 48,
  color = "#4F6BFF",
  className = "",
}: {
  stream: MediaStream | null;
  bars?: number;
  color?: string;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !stream) return;

    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);

    const data = new Uint8Array(analyser.frequencyBinCount);
    // a voz está quase toda entre ~80 Hz e ~4 kHz: usamos só essa parte do espectro
    const binHz = ctx.sampleRate / analyser.fftSize;
    const from = Math.max(1, Math.floor(80 / binHz));
    const to = Math.min(data.length - 1, Math.ceil(4000 / binHz));
    const levels = new Float32Array(bars);

    const g = canvas.getContext("2d");
    let frame = 0;

    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!g) return;

      // ajusta ao tamanho real (ecrãs retina)
      const dpr = window.devicePixelRatio || 1;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);

      analyser.getByteFrequencyData(data);

      const gap = 2;
      const barW = Math.max(2, (w - gap * (bars - 1)) / bars);
      const half = bars / 2;

      for (let i = 0; i < bars; i++) {
        // espelhado: graves ao centro, agudos nas pontas (fica simétrico como no WhatsApp)
        const k = Math.abs(i - half + 0.5) / half;
        const bin = Math.round(from + k * (to - from));
        const v = data[bin] / 255;
        // sobe depressa, desce devagar
        levels[i] = v > levels[i] ? v : levels[i] * 0.88 + v * 0.12;

        const barH = Math.max(3, levels[i] * h * 0.95);
        const x = i * (barW + gap);
        const y = (h - barH) / 2;
        g.fillStyle = color;
        g.globalAlpha = 0.45 + levels[i] * 0.55;
        if (typeof g.roundRect === "function") {
          g.beginPath();
          g.roundRect(x, y, barW, barH, barW / 2);
          g.fill();
        } else {
          g.fillRect(x, y, barW, barH);
        }
      }
      g.globalAlpha = 1;
    };
    draw();

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      void ctx.close().catch(() => {});
    };
  }, [stream, bars, color]);

  return <canvas ref={canvasRef} aria-hidden className={`h-8 w-full ${className}`} />;
}