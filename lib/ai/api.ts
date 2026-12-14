import axios from "axios";
import { api } from "@/lib/authentication/api";
import { getToken } from "@/lib/authentication/session";
import type {
  AiConversation,
  AiConversationCreated,
  AiMessageDto,
} from "./types";

const API = process.env.NEXT_PUBLIC_API_URL;

// os erros da IA vêm como { codigo, mensagem }
function errorMessage(err: unknown, fallback: string): string {
  if (axios.isAxiosError(err)) {
    return err.response?.data?.mensagem ?? fallback;
  }
  return fallback;
}

export async function createAiConversation(): Promise<AiConversationCreated> {
  try {
    const res = await api.post<AiConversationCreated>("/api/ai/chat/conversas");
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível iniciar a conversa."));
  }
}

export async function listAiConversations(): Promise<AiConversation[]> {
  try {
    const res = await api.get<AiConversation[]>("/api/ai/chat/conversas");
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível carregar o histórico."));
  }
}

export async function getAiMessages(id: number): Promise<AiMessageDto[]> {
  try {
    const res = await api.get<AiMessageDto[]>(
      `/api/ai/chat/conversas/${id}/mensagens`,
    );
    return res.data;
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível abrir a conversa."));
  }
}

export async function deleteAiConversation(id: number): Promise<void> {
  try {
    await api.delete(`/api/ai/chat/conversas/${id}`);
  } catch (err) {
    throw new Error(errorMessage(err, "Não foi possível apagar a conversa."));
  }
}

// lê um bloco SSE ("event: x" + "data: {...}") e devolve o nome e o JSON
function parseEvent(raw: string): { name: string; data: Record<string, string> } | null {
  let name = "message";
  const dataLines: string[] = [];
  for (const line of raw.split("\n")) {
    if (line.startsWith("event:")) name = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trimStart());
  }
  if (dataLines.length === 0) return null;
  try {
    return { name, data: JSON.parse(dataLines.join("\n")) };
  } catch {
    return null;
  }
}

/**
 * Envia a pergunta e vai chamando onToken com cada bocado da resposta.
 * Devolve o título da conversa (evento "fim"), se vier.
 * Usa fetch porque o EventSource do browser não deixa pôr o token.
 */
export async function streamAiAnswer(
  conversationId: number,
  message: string,
  onToken: (t: string) => void,
  signal?: AbortSignal,
): Promise<string | null> {
  const res = await fetch(`${API}/api/ai/chat/conversas/${conversationId}/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "text/event-stream",
      Authorization: `Bearer ${getToken() ?? ""}`,
    },
    body: JSON.stringify({ mensagem: message }),
    signal,
  });

  if (!res.ok || !res.body) {
    let msg = "O Ingenium não conseguiu responder agora.";
    try {
      const data = await res.json();
      if (data?.mensagem) msg = data.mensagem;
    } catch {}
    throw new Error(msg);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let title: string | null = null;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, "\n");

    let idx: number;
    while ((idx = buffer.indexOf("\n\n")) !== -1) {
      const raw = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 2);
      const evt = parseEvent(raw);
      if (!evt) continue;

      if (evt.name === "token") onToken(evt.data.t ?? "");
      else if (evt.name === "fim") title = evt.data.titulo ?? null;
      else if (evt.name === "erro") {
        throw new Error(evt.data.erro ?? "O Ingenium não conseguiu responder agora.");
      }
    }
  }
  return title;
}