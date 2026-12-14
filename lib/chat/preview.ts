import type { ResponseMessage } from "./types";

type CallRecord = {
  status?: string;
  video?: boolean;
  seconds?: number;
};

function parseCall(json: string | null): CallRecord {
  try {
    return json ? (JSON.parse(json) as CallRecord) : {};
  } catch {
    return {};
  }
}

export function formatDuration(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;

  return `${m}:${String(s).padStart(2, "0")}`;
}

export function callLabel(json: string | null): string {
  const c = parseCall(json);
  const kind = c.video
    ? "Chamada de vídeo"
    : "Chamada de voz";

  switch (c.status) {
    case "ENDED":
      return `${kind} · ${formatDuration(c.seconds ?? 0)}`;
    case "MISSED":
      return "Chamada perdida";
    case "REJECTED":
      return "Chamada recusada";
    default:
      return "Chamada";
  }
}

export function previewOf(m: ResponseMessage): string {
  if (m.deletedAt) return "Mensagem apagada";
  if (m.type === "CALL") return callLabel(m.message);
  if (m.message && m.message.trim()) return m.message;

  switch (m.type) {
    case "IMAGE":
      return "Imagem";
    case "AUDIO":
      return "Áudio";
    case "FILE":
      return "Ficheiro";
    default:
      return "";
  }
}