"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/authentication/api";
import { getToken } from "@/lib/authentication/session";

export type CallAction = "invite" | "accept" | "reject" | "cancel" | "add";

export type CallEvent = {
  type:
    | "incoming"
    | "ringing"
    | "accepted"
    | "rejected"
    | "cancelled"
    | "missed"
    | "busy"
    | "handled-elsewhere"
    | "member-ringing"
    | "member-accepted"
    | "member-rejected"
    | "member-missed"
    | "member-busy"
    | "error";
  roomId: string;
  from: string | null;
  fromName: string | null;
  video: boolean;
  /** "group" num convite para entrar numa chamada de grupo */
  reason: string | null;
};

export type CallStatus =
  | "idle"
  | "calling"
  | "incoming"
  | "connecting"
  | "active";

/** Outra pessoa dentro da chamada. */
export type Participant = {
  id: string; // id da ligação na sala (não é o id do utilizador)
  userId: string | null;
  name: string;
  audio: boolean;
  video: boolean;
  connected: boolean;
};

export type CallState = {
  status: CallStatus;
  roomId: string | null;
  otherName: string;
  /** a chamada está em modo vídeo (começou assim ou alguém ligou a câmara) */
  video: boolean;
  /** eu é que liguei */
  outgoing: boolean;
  /** convite para entrar numa chamada de grupo */
  group: boolean;
  muted: boolean;
  /** a minha câmara está desligada (ou nunca foi ligada) */
  cameraOff: boolean;
  /** som pelo altifalante (true) ou normal (false) */
  speaker: boolean;
  startedAt: number | null;
  participants: Participant[];
  /** pessoas convidadas a entrar que ainda estão a tocar */
  inviting: { userId: string; name: string }[];
  notice: string;
};

export type CallStats = {
  route: "direct" | "relay" | "unknown";
  rttMs: number | null;
  lossPercent: number | null;
  audioCodec: string | null;
  videoCodec: string | null;
  inKbps: number | null;
  outKbps: number | null;
};

const IDLE: CallState = {
  status: "idle",
  roomId: null,
  otherName: "",
  video: false,
  outgoing: false,
  group: false,
  muted: false,
  cameraOff: true,
  speaker: false,
  startedAt: null,
  participants: [],
  inviting: [],
  notice: "",
};

type SignalPeer = {
  id: string;
  userId?: string;
  name?: string;
  audio?: boolean;
  video?: boolean;
};

type SignalMsg = {
  type: string;
  id?: string;
  peers?: SignalPeer[];
  from?: string;
  userId?: string;
  name?: string;
  data?: {
    description?: RTCSessionDescriptionInit;
    candidate?: RTCIceCandidateInit;
  };
  audio?: boolean;
  video?: boolean;
  code?: string;
};

type PeerConn = {
  pc: RTCPeerConnection;
  pendingIce: RTCIceCandidateInit[];
  makingOffer: boolean;
};

async function getMedia(video: boolean): Promise<MediaStream> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error(
      "A câmara e o microfone só funcionam em HTTPS ou em localhost.",
    );
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      audio: true,
      video,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      throw new Error(
        "Permita o acesso ao microfone e à câmara no browser.",
      );
    }
    throw new Error(
      "Não foi possível aceder ao microfone ou à câmara.",
    );
  }
}

export function useCall(
  sendCall: (
    action: CallAction,
    roomId: string,
    video?: boolean,
    userId?: string,
  ) => void,
) {
  const [call, setCall] = useState<CallState>(IDLE);
  const [localStream, setLocalStream] =
    useState<MediaStream | null>(null);
  /** id da ligação -> som/imagem dessa pessoa */
  const [remoteStreams, setRemoteStreams] = useState<
    Record<string, MediaStream>
  >({});

  const callRef = useRef<CallState>(IDLE);
  const sendCallRef = useRef(sendCall);

  useEffect(() => {
    sendCallRef.current = sendCall;
  }, [sendCall]);

  const localRef = useRef<MediaStream | null>(null);
  const peersRef = useRef(new Map<string, PeerConn>());
  const myPeerId = useRef<string>("");
  const wsRef = useRef<WebSocket | null>(null);
  const pingRef =
    useRef<ReturnType<typeof setInterval> | null>(null);
  const noticeRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const iceRef = useRef<RTCIceServer[]>([]);
  const lastBytes = useRef<{ t: number; inB: number; outB: number } | null>(null);

  // Sincroniza os separadores abertos no mesmo browser:
  // quando um atende/recusa, os outros param de tocar.
  const channelRef = useRef<BroadcastChannel | null>(null);

  const broadcast = useCallback((roomId: string | null) => {
    if (roomId) channelRef.current?.postMessage({ type: "handled", roomId });
  }, []);

  const update = useCallback((patch: Partial<CallState>) => {
    callRef.current = { ...callRef.current, ...patch };
    setCall(callRef.current);
  }, []);

  const patchParticipant = useCallback(
    (id: string, patch: Partial<Participant>) => {
      const list = callRef.current.participants;
      const exists = list.some((p) => p.id === id);
      update({
        participants: exists
          ? list.map((p) => (p.id === id ? { ...p, ...patch } : p))
          : [
              ...list,
              {
                id,
                userId: null,
                name: "Participante",
                audio: true,
                video: false,
                connected: false,
                ...patch,
              },
            ],
      });
    },
    [update],
  );

  const showNotice = useCallback(
    (notice: string) => {
      update({ notice });
      if (noticeRef.current) clearTimeout(noticeRef.current);
      noticeRef.current = setTimeout(() => update({ notice: "" }), 4000);
    },
    [update],
  );

  const cleanup = useCallback(() => {
    if (pingRef.current) clearInterval(pingRef.current);
    pingRef.current = null;

    const ws = wsRef.current;
    wsRef.current = null;

    if (ws) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "leave" }));
      }
      ws.onopen = null;
      ws.onmessage = null;
      ws.onclose = null;
      ws.close();
    }

    peersRef.current.forEach((p) => p.pc.close());
    peersRef.current.clear();
    myPeerId.current = "";
    lastBytes.current = null;
    localRef.current?.getTracks().forEach((track) => track.stop());
    localRef.current = null;
    setLocalStream(null);
    setRemoteStreams({});
  }, []);

  const finish = useCallback(
    (notice = "") => {
      cleanup();
      update({ ...IDLE, notice });

      if (noticeRef.current) clearTimeout(noticeRef.current);
      if (notice) {
        noticeRef.current = setTimeout(
          () => update({ notice: "" }),
          4000,
        );
      }
    },
    [cleanup, update],
  );

  const sendWs = useCallback((payload: object) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const sendState = useCallback(() => {
    const current = callRef.current;
    sendWs({
      type: "state",
      audio: !current.muted,
      video: !current.cameraOff,
    });
  }, [sendWs]);

  /** Alguém saiu: fecha a ligação com essa pessoa; sem ninguém, a chamada acaba. */
  const dropPeer = useCallback(
    (id: string, notice?: string) => {
      const peer = peersRef.current.get(id);
      peer?.pc.close();
      peersRef.current.delete(id);
      setRemoteStreams((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });

      const left = callRef.current.participants.find((p) => p.id === id);
      const rest = callRef.current.participants.filter((p) => p.id !== id);
      update({ participants: rest });

      if (rest.length === 0 && callRef.current.status !== "idle") {
        finish(notice ?? "Chamada terminada");
      } else if (left) {
        showNotice(`${left.name} saiu da chamada`);
      }
    },
    [update, finish, showNotice],
  );

  const sendOffer = useCallback(
    async (peerId: string) => {
      const peer = peersRef.current.get(peerId);
      if (!peer) return;
      try {
        peer.makingOffer = true;
        const offer = await peer.pc.createOffer();
        await peer.pc.setLocalDescription(offer);
        sendWs({
          type: "signal",
          to: peerId,
          data: { description: peer.pc.localDescription },
        });
      } finally {
        peer.makingOffer = false;
      }
    },
    [sendWs],
  );

  const createPc = useCallback(
    (peerId: string) => {
      const pc = new RTCPeerConnection({
        iceServers: iceRef.current,
      });
      const entry: PeerConn = { pc, pendingIce: [], makingOffer: false };
      peersRef.current.set(peerId, entry);

      const local = localRef.current;
      if (local) {
        local.getTracks().forEach((track) =>
          pc.addTrack(track, local),
        );
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: "signal",
            to: peerId,
            data: { candidate: event.candidate.toJSON() },
          });
        }
      };

      pc.ontrack = (event) => {
        const stream = event.streams[0] ?? new MediaStream([event.track]);
        // novo objecto para o React reparar em faixas novas (ex.: câmara ligada a meio)
        setRemoteStreams((prev) => ({
          ...prev,
          [peerId]: new MediaStream(stream.getTracks()),
        }));
        event.track.onunmute = () =>
          setRemoteStreams((prev) => ({
            ...prev,
            [peerId]: new MediaStream(stream.getTracks()),
          }));
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "connected") {
          patchParticipant(peerId, { connected: true });
          if (callRef.current.status !== "active") {
            update({
              status: "active",
              startedAt: callRef.current.startedAt ?? Date.now(),
            });
          }
        }
        if (pc.connectionState === "failed") {
          dropPeer(peerId, "Falha na ligação da chamada");
        }
      };

      return entry;
    },
    [sendWs, update, patchParticipant, dropPeer],
  );

  const onSignalMessage = useCallback(
    async (msg: SignalMsg) => {
      try {
        switch (msg.type) {
          case "welcome": {
            myPeerId.current = msg.id ?? "";
            const peers = msg.peers ?? [];
            update({
              participants: peers.map((p) => ({
                id: p.id,
                userId: p.userId ?? null,
                name: p.name || "Participante",
                audio: p.audio !== false,
                video: !!p.video,
                connected: false,
              })),
            });
            // quem chega liga-se a todos os que já lá estão
            for (const peer of peers) {
              createPc(peer.id);
              await sendOffer(peer.id);
            }
            break;
          }

          case "peer-joined": {
            if (!msg.id) return;
            patchParticipant(msg.id, {
              userId: msg.userId ?? null,
              name: msg.name || "Participante",
              audio: msg.audio !== false,
              video: !!msg.video,
            });
            // tira da lista "a chamar..." quem acabou de entrar
            if (msg.userId) {
              update({
                inviting: callRef.current.inviting.filter(
                  (i) => i.userId !== msg.userId,
                ),
              });
            }
            break;
          }

          case "signal": {
            const from = msg.from;
            const data = msg.data;
            if (!from || !data) return;

            const peer = peersRef.current.get(from) ?? createPc(from);
            const pc = peer.pc;

            if (data.description) {
              const isOffer = data.description.type === "offer";
              const collision =
                isOffer && (peer.makingOffer || pc.signalingState !== "stable");
              // "perfect negotiation": em caso de choque, o lado "educado" cede
              const polite = myPeerId.current < from;
              if (collision && !polite) return;
              if (collision) {
                await pc.setLocalDescription({ type: "rollback" });
              }

              await pc.setRemoteDescription(data.description);

              for (const candidate of peer.pendingIce) {
                await pc.addIceCandidate(candidate).catch(() => {});
              }
              peer.pendingIce = [];

              if (isOffer) {
                const answer = await pc.createAnswer();
                await pc.setLocalDescription(answer);

                sendWs({
                  type: "signal",
                  to: from,
                  data: { description: pc.localDescription },
                });
              }
            } else if (data.candidate) {
              if (pc.remoteDescription) {
                await pc.addIceCandidate(data.candidate).catch(() => {});
              } else {
                peer.pendingIce.push(data.candidate);
              }
            }
            break;
          }

          case "state": {
            if (!msg.from) return;
            patchParticipant(msg.from, {
              audio: msg.audio !== false,
              video: msg.video === true,
            });
            // alguém ligou a câmara numa chamada de voz: passa a vídeo
            if (msg.video === true && !callRef.current.video) {
              update({ video: true });
            }
            break;
          }

          case "peer-left":
            if (msg.id) dropPeer(msg.id);
            break;

          case "error":
            finish(
              msg.code === "room-full"
                ? "A chamada está cheia"
                : "Erro na chamada",
            );
            break;
        }
      } catch {
        // um erro com uma pessoa não deita abaixo a chamada toda
      }
    },
    [createPc, sendOffer, sendWs, update, patchParticipant, dropPeer, finish],
  );

  const joinRoom = useCallback(
    async (roomId: string) => {
      if (wsRef.current) return;
      update({ status: "connecting" });

      try {
        const { data } = await api.get<{
          iceServers: RTCIceServer[];
        }>("/api/call/ice");
        iceRef.current = data.iceServers;
      } catch {
        finish("Não foi possível iniciar a chamada.");
        return;
      }

      const base = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(
        /^http/,
        "ws",
      );
      const ws = new WebSocket(
        `${base}/call?token=${encodeURIComponent(getToken() ?? "")}`,
      );
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: "join",
            room: roomId,
            audio: !callRef.current.muted,
            video: !callRef.current.cameraOff,
          }),
        );
        pingRef.current = setInterval(
          () => sendWs({ type: "ping" }),
          30000,
        );
      };

      ws.onmessage = (event) =>
        onSignalMessage(JSON.parse(event.data) as SignalMsg);

      ws.onclose = () => {
        if (wsRef.current === ws) finish("Ligação perdida");
      };
    },
    [update, finish, sendWs, onSignalMessage],
  );

  const removeInviting = useCallback(
    (userId: string | null) => {
      update({
        inviting: callRef.current.inviting.filter((i) => i.userId !== userId),
      });
    },
    [update],
  );

  const handleCallEvent = useCallback(
    (event: CallEvent) => {
      const current = callRef.current;

      if (event.type === "incoming") {
        if (current.status !== "idle") {
          sendCallRef.current("reject", event.roomId);
          return;
        }

        update({
          ...IDLE,
          status: "incoming",
          roomId: event.roomId,
          otherName: event.fromName ?? "Utilizador",
          video: event.video,
          group: event.reason === "group",
        });
        return;
      }

      if (event.roomId !== current.roomId) return;

      switch (event.type) {
        case "accepted":
          // Se este separador ainda está a "tocar", foi atendida noutro separador/dispositivo:
          // não entra na sala (senão a mesma pessoa entrava duas vezes).
          if (current.status === "incoming") {
            finish();
            break;
          }
          joinRoom(event.roomId);
          break;
        case "handled-elsewhere":
          // recusada/atendida noutro separador ou dispositivo
          finish();
          break;
        case "rejected":
          finish("Chamada recusada");
          break;
        case "cancelled":
          finish("Chamada cancelada");
          break;
        case "missed":
          finish(
            current.status === "incoming"
              ? "Chamada perdida"
              : "Sem resposta",
          );
          break;
        case "busy":
          finish("O utilizador está ocupado");
          break;

        // ---- convites para a chamada de grupo ----
        case "member-ringing":
          if (event.from && !current.inviting.some((i) => i.userId === event.from)) {
            update({
              inviting: [
                ...current.inviting,
                { userId: event.from, name: event.fromName ?? "Utilizador" },
              ],
            });
          }
          break;
        case "member-accepted":
          showNotice(`${event.fromName ?? "Alguém"} aceitou e está a entrar`);
          break;
        case "member-rejected":
          removeInviting(event.from);
          showNotice(`${event.fromName ?? "O convidado"} recusou`);
          break;
        case "member-missed":
          removeInviting(event.from);
          showNotice(`${event.fromName ?? "O convidado"} não atendeu`);
          break;
        case "member-busy":
          removeInviting(event.from);
          showNotice(`${event.fromName ?? "O convidado"} está ocupado`);
          break;

        case "error":
          if (current.status === "active" || current.status === "connecting") {
            showNotice("Não foi possível convidar essa pessoa");
            break;
          }
          finish(
            event.reason === "forbidden"
              ? "Não é possível ligar a este utilizador"
              : "A chamada já não está disponível",
          );
          break;
      }
    },
    [update, finish, joinRoom, showNotice, removeInviting],
  );

  const startCall = useCallback(
    async (
      roomId: string,
      otherName: string,
      video: boolean,
    ) => {
      const initialCall = callRef.current;
      if (initialCall.status !== "idle") return;

      update({
        ...IDLE,
        status: "calling",
        roomId,
        otherName,
        video,
        outgoing: true,
        cameraOff: !video,
      });

      try {
        const stream = await getMedia(video);

        if (callRef.current.status !== "calling") {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        localRef.current = stream;
        setLocalStream(stream);
      } catch (err) {
        finish(
          err instanceof Error
            ? err.message
            : "Erro ao iniciar a chamada",
        );
        return;
      }

      sendCallRef.current("invite", roomId, video);
    },
    [update, finish],
  );

  const accept = useCallback(async () => {
    const current = callRef.current;
    if (current.status !== "incoming" || !current.roomId) return;
    const roomId = current.roomId;

    try {
      const stream = await getMedia(current.video);

      if (callRef.current.status !== "incoming") {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      localRef.current = stream;
      setLocalStream(stream);
    } catch (err) {
      sendCallRef.current("reject", roomId);
      finish(
        err instanceof Error ? err.message : "Erro ao atender",
      );
      return;
    }

    update({ status: "connecting", cameraOff: !current.video });
    sendCallRef.current("accept", roomId);
    broadcast(roomId);
  }, [update, finish, broadcast]);

  const reject = useCallback(() => {
    const roomId = callRef.current.roomId;
    if (roomId) sendCallRef.current("reject", roomId);
    broadcast(roomId);
    finish();
  }, [finish, broadcast]);

  const cancel = useCallback(() => {
    const roomId = callRef.current.roomId;
    if (roomId) sendCallRef.current("cancel", roomId);
    finish();
  }, [finish]);

  const hangUp = useCallback(
    () => finish("Chamada terminada"),
    [finish],
  );

  const toggleMute = useCallback(() => {
    const next = !callRef.current.muted;
    localRef.current
      ?.getAudioTracks()
      .forEach((track) => (track.enabled = !next));
    update({ muted: next });
    sendState();
  }, [update, sendState]);

  /**
   * Liga/desliga a minha câmara. Numa chamada de voz, a primeira vez pede a câmara,
   * junta a imagem a todas as ligações (renegocia) e a chamada passa a vídeo.
   */
  const toggleCamera = useCallback(async () => {
    const local = localRef.current;
    if (!local) return;
    const videoTracks = local.getVideoTracks();

    if (videoTracks.length > 0) {
      const next = !callRef.current.cameraOff;
      videoTracks.forEach((track) => (track.enabled = !next));
      update({ cameraOff: next });
      sendState();
      return;
    }

    let track: MediaStreamTrack;
    try {
      const camera = await navigator.mediaDevices.getUserMedia({ video: true });
      track = camera.getVideoTracks()[0];
    } catch {
      showNotice("Não foi possível ligar a câmara.");
      return;
    }
    if (!localRef.current) {
      track.stop();
      return;
    }

    localRef.current.addTrack(track);
    setLocalStream(new MediaStream(localRef.current.getTracks()));
    update({ video: true, cameraOff: false });

    for (const [peerId, peer] of peersRef.current) {
      peer.pc.addTrack(track, localRef.current);
      await sendOffer(peerId).catch(() => {});
    }
    sendState();
  }, [update, sendState, sendOffer, showNotice]);

  /** Altifalante ou som normal (o ecrã escolhe a saída de som; ver CallOverlay). */
  const toggleSpeaker = useCallback(() => {
    update({ speaker: !callRef.current.speaker });
  }, [update]);

  /** Convida mais alguém para esta chamada (fica uma chamada de grupo). */
  const addMember = useCallback(
    (userId: string, name: string) => {
      const current = callRef.current;
      if (!current.roomId) return;
      if (current.inviting.some((i) => i.userId === userId)) return;
      update({ inviting: [...current.inviting, { userId, name }] });
      sendCallRef.current("add", current.roomId, undefined, userId);
    },
    [update],
  );

  /** Estatísticas da ligação (para o painel "Informação da chamada"). */
  const getStats = useCallback(async (): Promise<CallStats> => {
    const result: CallStats = {
      route: "unknown",
      rttMs: null,
      lossPercent: null,
      audioCodec: null,
      videoCodec: null,
      inKbps: null,
      outKbps: null,
    };

    let lost = 0;
    let received = 0;
    let inBytes = 0;
    let outBytes = 0;
    let rtts: number[] = [];

    for (const { pc } of peersRef.current.values()) {
      const report = await pc.getStats();
      const byId = new Map<string, RTCStats & Record<string, unknown>>();
      report.forEach((s) => byId.set(s.id, s as RTCStats & Record<string, unknown>));

      report.forEach((raw) => {
        const s = raw as RTCStats & Record<string, unknown>;
        if (s.type === "candidate-pair" && (s.nominated || s.selected) && s.state === "succeeded") {
          if (typeof s.currentRoundTripTime === "number") {
            rtts = [...rtts, s.currentRoundTripTime * 1000];
          }
          const localCand = byId.get(String(s.localCandidateId));
          if (localCand) {
            const type = localCand.candidateType;
            result.route = type === "relay" ? "relay" : result.route === "relay" ? "relay" : "direct";
          }
        }
        if (s.type === "inbound-rtp") {
          lost += Number(s.packetsLost ?? 0);
          received += Number(s.packetsReceived ?? 0);
          inBytes += Number(s.bytesReceived ?? 0);
          const codec = byId.get(String(s.codecId));
          const mime = codec ? String(codec.mimeType ?? "").split("/")[1] : null;
          if (s.kind === "audio" && mime) result.audioCodec = mime;
          if (s.kind === "video" && mime) result.videoCodec = mime;
        }
        if (s.type === "outbound-rtp") {
          outBytes += Number(s.bytesSent ?? 0);
        }
      });
    }

    if (rtts.length) result.rttMs = Math.round(Math.max(...rtts));
    if (received + lost > 0) {
      result.lossPercent = Math.round((lost / (received + lost)) * 1000) / 10;
    }

    const now = Date.now();
    const prev = lastBytes.current;
    if (prev && now > prev.t) {
      const secs = (now - prev.t) / 1000;
      result.inKbps = Math.max(0, Math.round(((inBytes - prev.inB) * 8) / 1000 / secs));
      result.outKbps = Math.max(0, Math.round(((outBytes - prev.outB) * 8) / 1000 / secs));
    }
    lastBytes.current = { t: now, inB: inBytes, outB: outBytes };

    return result;
  }, []);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("ingenium-call");
    channelRef.current = channel;
    channel.onmessage = (event: MessageEvent<{ type: string; roomId: string }>) => {
      const current = callRef.current;
      if (
        event.data?.type === "handled" &&
        current.status === "incoming" &&
        current.roomId === event.data.roomId
      ) {
        finish();
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [finish]);

  useEffect(() => cleanup, [cleanup]);

  return {
    call,
    localStream,
    remoteStreams,
    startCall,
    accept,
    reject,
    cancel,
    hangUp,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
    addMember,
    getStats,
    handleCallEvent,
  };
}