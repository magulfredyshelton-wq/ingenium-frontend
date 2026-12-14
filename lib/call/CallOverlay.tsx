"use client";

import {
  IconArrowDownLeft,
  IconArrowUpRight,
  IconEar,
  IconInfoCircle,
  IconMicrophone,
  IconMicrophoneOff,
  IconPhone,
  IconPhoneOff,
  IconSearch,
  IconUserPlus,
  IconUsersGroup,
  IconVideo,
  IconVideoOff,
  IconVideoPlus,
  IconVolume,
  IconX,
} from "@tabler/icons-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { formatDuration } from "@/lib/chat/preview";
import type { CallStats, Participant, useCall } from "@/lib/call/useCall";
import { useRingtone } from "./useRingtone";

const round = "grid size-14 place-items-center rounded-full";

export type CallContact = {
  otherUserId: string;
  otherUserName: string;
  otherUserAvatarUrl?: string | null;
};

type SinkMedia = HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> };

/**
 * Escolhe a saída de som de todos os <video>/<audio> da chamada.
 * Altifalante = saída "speaker"; normal = saída de comunicações/auscultador (se o sistema a tiver).
 * Os browsers só deixam escolher a saída onde existe setSinkId (Chrome/Edge no computador e alguns Android).
 */
function useAudioOutput(speaker: boolean, active: boolean, onUnsupported: () => void) {
  const elements = useRef(new Set<SinkMedia>());
  const sinkRef = useRef<string>("default");
  const warned = useRef(false);

  const apply = useCallback(async (el: SinkMedia) => {
    if (typeof el.setSinkId !== "function") return;
    try {
      await el.setSinkId(sinkRef.current);
    } catch {
      // saída indisponível: fica a predefinida
    }
  }, []);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;

    (async () => {
      const supported =
        typeof (HTMLMediaElement.prototype as SinkMedia).setSinkId === "function";
      if (!supported) {
        if (speaker && !warned.current) {
          warned.current = true;
          onUnsupported();
        }
        return;
      }

      let devices: MediaDeviceInfo[] = [];
      try {
        devices = (await navigator.mediaDevices.enumerateDevices()).filter(
          (d) => d.kind === "audiooutput",
        );
      } catch {
        devices = [];
      }

      const find = (re: RegExp) => devices.find((d) => re.test(d.label));
      const target = speaker
        ? find(/speaker|altifalante|alto-falante|altavoz/i)?.deviceId ?? "default"
        : devices.find((d) => d.deviceId === "communications")?.deviceId ??
          find(/earpiece|receiver|auscultador|headset|auricular/i)?.deviceId ??
          "default";

      if (cancelled) return;
      sinkRef.current = target;
      elements.current.forEach((el) => void apply(el));
    })();

    return () => {
      cancelled = true;
    };
  }, [speaker, active, apply, onUnsupported]);

  /** ref para cada elemento de som/vídeo */
  const register = useCallback(
    (el: HTMLMediaElement | null) => {
      if (!el) return;
      elements.current.add(el as SinkMedia);
      void apply(el as SinkMedia);
    },
    [apply],
  );

  return register;
}

function Avatar({ name, url, size = "size-24 text-4xl" }: { name: string; url?: string | null; size?: string }) {
  return url ? (
    <img src={url} alt="" className={`${size} rounded-full object-cover`} />
  ) : (
    <span className={`grid ${size} place-items-center rounded-full bg-primary font-semibold`}>
      {name[0]?.toUpperCase() ?? "?"}
    </span>
  );
}

/** Uma pessoa na chamada: vídeo se tiver câmara ligada, senão o avatar (o som toca sempre). */
function RemoteTile({
  participant,
  stream,
  videoMode,
  register,
  big,
}: {
  participant: Participant;
  stream?: MediaStream;
  videoMode: boolean;
  register: (el: HTMLMediaElement | null) => void;
  big: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (ref.current && ref.current.srcObject !== (stream ?? null)) {
      ref.current.srcObject = stream ?? null;
    }
  }, [stream]);

  const hasVideo =
    videoMode && participant.video && !!stream?.getVideoTracks().some((t) => t.readyState === "live");

  return (
    <div className="relative min-h-0 overflow-hidden rounded-2xl bg-navy/80">
      <video
        ref={(el) => {
          ref.current = el;
          register(el);
        }}
        autoPlay
        playsInline
        className={hasVideo ? "absolute inset-0 h-full w-full object-cover" : "absolute size-px opacity-0"}
      />
      {!hasVideo && (
        <div className="absolute inset-0 grid place-content-center justify-items-center gap-2">
          <Avatar name={participant.name} size={big ? "size-24 text-4xl" : "size-16 text-2xl"} />
          {!big && <span className="text-sm font-medium">{participant.name}</span>}
        </div>
      )}
      {!big && (
        <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-xs">
          {!participant.audio && <IconMicrophoneOff size={13} />}
          {participant.name}
        </span>
      )}
      {!participant.connected && (
        <span className="absolute right-2 top-2 rounded-full bg-black/50 px-2 py-0.5 text-[11px]">
          A ligar...
        </span>
      )}
    </div>
  );
}

function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 md:items-center" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[80svh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-4 text-navy md:rounded-3xl"
        style={{ animation: "ing-sheet .28s cubic-bezier(.2,.8,.2,1)" }}
      >
        <div className="mb-3 flex items-center">
          <h3 className="flex-1 text-base font-semibold">{title}</h3>
          <button onClick={onClose} aria-label="Fechar" className="grid size-9 place-items-center rounded-full hover:bg-surface">
            <IconX size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function CallOverlay({
  c,
  contacts = [],
  myId,
}: {
  c: ReturnType<typeof useCall>;
  contacts?: CallContact[];
  myId?: string | null;
}) {
  const { call, localStream, remoteStreams } = c;
  const localRef = useRef<HTMLVideoElement>(null);
  const inCall = call.status === "connecting" || call.status === "active";
  const [elapsed, setElapsed] = useState(0);
  const [panel, setPanel] = useState<null | "add" | "info">(null);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState<CallStats | null>(null);
  const [hint, setHint] = useState("");

  useRingtone(call.status, call.otherName);

  const onUnsupported = useCallback(() => {
    setHint("Neste browser não dá para escolher a saída de som. Usa os botões de volume do telemóvel.");
    setTimeout(() => setHint(""), 5000);
  }, []);
  const register = useAudioOutput(call.speaker, inCall, onUnsupported);

  useEffect(() => {
    if (localRef.current) localRef.current.srcObject = localStream;
  }, [localStream, inCall, call.cameraOff]);

  // contador: começa quando a chamada fica ligada
  useEffect(() => {
    if (!call.startedAt) return;
    const startedAt = call.startedAt;
    const tick = () => setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    tick();
    const id = setInterval(tick, 1000);
    return () => {
      clearInterval(id);
      setElapsed(0);
    };
  }, [call.startedAt]);

  // estatísticas só enquanto o painel de informação está aberto
  useEffect(() => {
    if (panel !== "info" || !inCall) return;
    let active = true;
    const load = () =>
      void c.getStats().then((s) => {
        if (active) setStats(s);
      });
    load();
    const id = setInterval(load, 2000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [panel, inCall, c]);

  // fecha os painéis quando a chamada acaba
  useEffect(() => {
    if (call.status === "idle") setPanel(null);
  }, [call.status]);

  const inCallIds = useMemo(
    () =>
      new Set([
        ...call.participants.map((p) => p.userId).filter(Boolean),
        ...call.inviting.map((i) => i.userId),
        myId ?? "",
      ]),
    [call.participants, call.inviting, myId],
  );

  const candidates = contacts.filter(
    (ct) =>
      !inCallIds.has(ct.otherUserId) &&
      ct.otherUserName.toLowerCase().includes(search.trim().toLowerCase()),
  );

  if (call.status === "idle") {
    return call.notice ? (
      <div role="status" className="fixed left-1/2 top-4 z-[70] -translate-x-1/2 rounded-full bg-navy px-4 py-2 text-sm text-white shadow-lg">
        {call.notice}
      </div>
    ) : null;
  }

  // ---------- a tocar (a chamar ou a receber) ----------
  if (call.status === "incoming" || call.status === "calling") {
    const incoming = call.status === "incoming";
    return (
      <div className="fade-in fixed inset-0 z-[70] flex flex-col items-center justify-center gap-6 bg-navy/95 p-6 text-white backdrop-blur">
        <span className="relative grid size-24 place-items-center rounded-full bg-primary text-4xl font-semibold">
          <span className="absolute inset-0 animate-ping rounded-full bg-primary/40" />
          <span className="relative">{call.group ? <IconUsersGroup size={40} /> : call.otherName[0] ?? "?"}</span>
        </span>
        <div className="text-center">
          <p className="text-xl font-semibold">{call.otherName}</p>
          <p className="text-sm text-white/70">
            {incoming
              ? call.group
                ? `Convida-te para uma chamada de grupo (${call.video ? "vídeo" : "voz"})`
                : `Chamada de ${call.video ? "vídeo" : "voz"}...`
              : "A chamar..."}
          </p>
        </div>
        <div className="flex gap-8">
          {incoming ? (
            <>
              <button onClick={c.reject} aria-label="Recusar" className={`${round} size-16 bg-red-500`}>
                <IconPhoneOff size={28} />
              </button>
              <button onClick={c.accept} aria-label="Atender" className={`${round} size-16 bg-green-500`}>
                <IconPhone size={28} />
              </button>
            </>
          ) : (
            <button onClick={c.cancel} aria-label="Cancelar chamada" className={`${round} size-16 bg-red-500`}>
              <IconPhoneOff size={28} />
            </button>
          )}
        </div>
      </div>
    );
  }

  // ---------- em chamada ----------
  const people = call.participants;
  const count = people.length;
  const title =
    count > 1
      ? `Grupo · ${count + 1} pessoas`
      : people[0]?.name ?? call.otherName;
  const someoneMuted = count === 1 && !people[0].audio;
  const myCameraOn = !call.cameraOff && !!localStream?.getVideoTracks().length;

  const grid =
    count <= 1
      ? "grid-cols-1 grid-rows-1"
      : count === 2
        ? "grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1"
        : count <= 4
          ? "grid-cols-2 grid-rows-2"
          : "grid-cols-2 grid-rows-3 md:grid-cols-3 md:grid-rows-2";

  return (
    <div className="fade-in fixed inset-0 z-[70] flex flex-col bg-black text-white">
      {/* topo */}
      <div className="relative z-10 flex items-start gap-2 bg-gradient-to-b from-black/70 to-transparent p-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{title}</p>
          <p className="text-sm text-white/80">
            {call.status === "connecting" && !call.startedAt
              ? "A ligar..."
              : `${formatDuration(elapsed)}${someoneMuted ? " · Microfone desligado" : ""}`}
            {call.speaker ? " · Altifalante" : ""}
          </p>
        </div>
        <button onClick={() => setPanel("info")} aria-label="Informação da chamada" className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25">
          <IconInfoCircle size={22} />
        </button>
        <button onClick={() => { setSearch(""); setPanel("add"); }} aria-label="Adicionar pessoas" className="grid size-10 place-items-center rounded-full bg-white/15 hover:bg-white/25">
          <IconUserPlus size={22} />
        </button>
      </div>

      {/* convidados a tocar */}
      {call.inviting.length > 0 && (
        <div className="relative z-10 -mt-2 flex flex-wrap gap-2 px-4">
          {call.inviting.map((i) => (
            <span key={i.userId} className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs">
              <span className="size-2 animate-pulse rounded-full bg-green-400" />A chamar {i.name}...
            </span>
          ))}
        </div>
      )}

      {/* pessoas */}
      <div className={`absolute inset-0 grid gap-1 p-1 ${count > 1 ? "pb-28 pt-20" : ""} ${grid}`}>
        {count === 0 ? (
          <div className="grid place-content-center justify-items-center gap-3">
            <Avatar name={call.otherName} />
            <p className="text-sm text-white/70">A ligar...</p>
          </div>
        ) : (
          people.map((p) => (
            <RemoteTile
              key={p.id}
              participant={p}
              stream={remoteStreams[p.id]}
              videoMode={call.video}
              register={register}
              big={count === 1}
            />
          ))
        )}
      </div>

      {/* a minha câmara */}
      {myCameraOn && (
        <video
          ref={localRef}
          autoPlay
          playsInline
          muted
          className="absolute bottom-28 right-4 z-10 h-36 w-24 -scale-x-100 rounded-xl bg-navy object-cover shadow-lg"
        />
      )}

      {(call.notice || hint) && (
        <p role="status" className="absolute left-1/2 top-24 z-20 max-w-[90%] -translate-x-1/2 rounded-full bg-black/70 px-4 py-2 text-center text-sm">
          {call.notice || hint}
        </p>
      )}

      {/* controlos */}
      <div className="absolute inset-x-0 bottom-0 z-10 flex justify-center gap-4 bg-gradient-to-t from-black/70 to-transparent p-6 pb-10">
        <button
          onClick={c.toggleMute}
          aria-label={call.muted ? "Ligar microfone" : "Desligar microfone"}
          className={`${round} ${call.muted ? "bg-white text-navy" : "bg-white/20"}`}
        >
          {call.muted ? <IconMicrophoneOff size={24} /> : <IconMicrophone size={24} />}
        </button>

        <button
          onClick={() => void c.toggleCamera()}
          aria-label={
            !call.video ? "Mudar para vídeo" : call.cameraOff ? "Ligar câmara" : "Desligar câmara"
          }
          title={!call.video ? "Mudar para vídeo" : undefined}
          className={`${round} ${call.video && call.cameraOff ? "bg-white text-navy" : "bg-white/20"}`}
        >
          {!call.video || !localStream?.getVideoTracks().length ? (
            <IconVideoPlus size={24} />
          ) : call.cameraOff ? (
            <IconVideoOff size={24} />
          ) : (
            <IconVideo size={24} />
          )}
        </button>

        <button
          onClick={c.toggleSpeaker}
          aria-label={call.speaker ? "Som normal" : "Altifalante"}
          aria-pressed={call.speaker}
          className={`${round} ${call.speaker ? "bg-white text-navy" : "bg-white/20"}`}
        >
          {call.speaker ? <IconVolume size={24} /> : <IconEar size={24} />}
        </button>

        <button onClick={c.hangUp} aria-label="Terminar chamada" className={`${round} bg-red-500`}>
          <IconPhoneOff size={24} />
        </button>
      </div>

      {/* adicionar pessoas */}
      {panel === "add" && (
        <Sheet title="Adicionar à chamada" onClose={() => setPanel(null)}>
          <label className="mb-3 flex h-10 items-center gap-2 rounded-full bg-surface px-3">
            <IconSearch size={18} className="text-navy/50" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Procurar nas tuas conversas"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            />
          </label>
          {candidates.length === 0 ? (
            <p className="py-6 text-center text-sm text-navy/60">
              Ninguém para adicionar. Só podes convidar pessoas com quem já tens conversa.
            </p>
          ) : (
            <ul className="space-y-1">
              {candidates.map((ct) => (
                <li key={ct.otherUserId}>
                  <button
                    onClick={() => {
                      c.addMember(ct.otherUserId, ct.otherUserName);
                      setPanel(null);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl p-2 text-left hover:bg-surface"
                  >
                    <span className="text-white">
                      <Avatar name={ct.otherUserName} url={ct.otherUserAvatarUrl} size="size-10 text-base" />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{ct.otherUserName}</span>
                    <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                      <IconPhone size={18} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}

      {/* informação da chamada */}
      {panel === "info" && (
        <Sheet title="Informação da chamada" onClose={() => setPanel(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-navy/55">Tipo</dt>
            <dd>{call.video ? "Vídeo" : "Voz"}{count > 1 ? " · grupo" : ""}</dd>
            <dt className="text-navy/55">Direção</dt>
            <dd className="flex items-center gap-1">
              {call.outgoing ? <IconArrowUpRight size={16} /> : <IconArrowDownLeft size={16} />}
              {call.outgoing ? "Feita por ti" : "Recebida"}
            </dd>
            <dt className="text-navy/55">Início</dt>
            <dd>
              {call.startedAt
                ? new Date(call.startedAt).toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })
                : "—"}
            </dd>
            <dt className="text-navy/55">Duração</dt>
            <dd>{formatDuration(elapsed)}</dd>
            <dt className="text-navy/55">Ligação</dt>
            <dd>
              {stats?.route === "relay"
                ? "Pelo servidor (TURN)"
                : stats?.route === "direct"
                  ? "Directa (P2P)"
                  : "—"}
            </dd>
            <dt className="text-navy/55">Latência</dt>
            <dd>{stats?.rttMs != null ? `${stats.rttMs} ms` : "—"}</dd>
            <dt className="text-navy/55">Perda de pacotes</dt>
            <dd>{stats?.lossPercent != null ? `${stats.lossPercent}%` : "—"}</dd>
            <dt className="text-navy/55">Recebido / enviado</dt>
            <dd>
              {stats?.inKbps != null ? `${stats.inKbps} / ${stats.outKbps} kbps` : "—"}
            </dd>
            <dt className="text-navy/55">Codecs</dt>
            <dd>{[stats?.audioCodec, stats?.videoCodec].filter(Boolean).join(" + ") || "—"}</dd>
            <dt className="text-navy/55">Som</dt>
            <dd>{call.speaker ? "Altifalante" : "Normal"}</dd>
          </dl>

          <h4 className="mb-2 mt-4 text-sm font-semibold">Participantes ({count + 1})</h4>
          <ul className="space-y-1 text-sm">
            <li className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2">
              <span className="flex-1">Tu</span>
              {call.muted ? <IconMicrophoneOff size={16} className="text-red-500" /> : <IconMicrophone size={16} />}
              {call.cameraOff ? <IconVideoOff size={16} className="text-navy/40" /> : <IconVideo size={16} />}
            </li>
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2">
                <span className="flex-1 truncate">
                  {p.name}
                  {!p.connected && <span className="ml-1 text-xs text-navy/50">(a ligar)</span>}
                </span>
                {p.audio ? <IconMicrophone size={16} /> : <IconMicrophoneOff size={16} className="text-red-500" />}
                {p.video ? <IconVideo size={16} /> : <IconVideoOff size={16} className="text-navy/40" />}
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  );
}