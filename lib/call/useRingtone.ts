"use client";

import { useEffect } from "react";
import type { CallStatus } from "./useCall";

/**
 * Som enquanto a chamada toca (Web Audio, sem ficheiros):
 *  - a receber: toque duplo, mais vibração no telemóvel e o título do separador a piscar;
 *  - a chamar: sinal de chamada mais suave.
 */
export function useRingtone(status: CallStatus, otherName: string) {
  useEffect(() => {
    if (status !== "incoming" && status !== "calling") return;

    const incoming = status === "incoming";
    const AudioCtx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    let ctx: AudioContext | null = null;
    try {
      ctx = AudioCtx ? new AudioCtx() : null;
    } catch {
      ctx = null;
    }

    function beep(at: number, freq: number, length: number, volume: number) {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume, at + 0.02);
      gain.gain.setValueAtTime(volume, at + length - 0.05);
      gain.gain.linearRampToValueAtTime(0, at + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + length);
    }

    function ring() {
      if (ctx) {
        void ctx.resume().catch(() => {});
        const t = ctx.currentTime;
        if (incoming) {
          beep(t, 880, 0.35, 0.18);
          beep(t + 0.45, 880, 0.35, 0.18);
        } else {
          beep(t, 440, 1.0, 0.06);
        }
      }
      if (incoming) navigator.vibrate?.([300, 150, 300]);
    }

    ring();
    const timer = setInterval(ring, incoming ? 2000 : 3000);

    // título do separador a piscar (útil se a app estiver noutro separador)
    const originalTitle = document.title;
    let flip = false;
    const titleTimer = incoming
      ? setInterval(() => {
          flip = !flip;
          document.title = flip ? `📞 ${otherName} a ligar...` : originalTitle;
        }, 1000)
      : null;

    return () => {
      clearInterval(timer);
      if (titleTimer) clearInterval(titleTimer);
      document.title = originalTitle;
      navigator.vibrate?.(0);
      void ctx?.close().catch(() => {});
    };
  }, [status, otherName]);
}