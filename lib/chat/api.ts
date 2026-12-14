import axios from "axios";
import { api } from "../authentication/api";
import type {
  CallHistoryItem,
  ChatFileResponse,
  Conversation,
  MessageInfo,
  MessagesRead,
  ResponseMessage,
  UserSummary,
} from "./types";

export async function getConversation(): Promise<Conversation[]> {
  return (await api.get<Conversation[]>("/chat/rooms")).data;
}

export async function getCallHistory(
  page = 0,
  size = 50,
): Promise<CallHistoryItem[]> {
  return (
    await api.get<CallHistoryItem[]>("/chat/calls", { params: { page, size } })
  ).data;
}

export async function getHistory(
  otherUserId: string,
): Promise<ResponseMessage[]> {
  return (
    await api.get<ResponseMessage[]>(`/chat/${otherUserId}/messages`)
  ).data;
}

export async function searchUsers(q: string): Promise<UserSummary[]> {
  return (
    await api.get<UserSummary[]>("/chat/users", {
      params: { q },
    })
  ).data;
}

function failure(error: unknown, fallback: string): Error {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.error;
    return new Error(typeof detail === "string" ? detail : fallback);
  }

  return error instanceof Error ? error : new Error(fallback);
}

export async function uploadChatFile(
  otherUserId: string,
  file: File,
  durationSeconds?: number,
): Promise<ChatFileResponse> {
  const form = new FormData();
  form.append("file", file);

  if (durationSeconds) {
    form.append("durationSeconds", String(durationSeconds));
  }

  try {
    return (
      await api.post<ChatFileResponse>(
        `/chat/${otherUserId}/files`,
        form,
      )
    ).data;
  } catch (error) {
    throw failure(error, "Não foi possível enviar o ficheiro.");
  }
}

export async function deleteChatMessage(
  messageId: string,
): Promise<ResponseMessage> {
  try {
    return (
      await api.delete<ResponseMessage>(
        `/chat/messages/${messageId}`,
      )
    ).data;
  } catch (error) {
    throw failure(error, "Não foi possível apagar a mensagem.");
  }
}

export async function forwardChatMessage(
  messageId: string,
  recipientId: string,
): Promise<ResponseMessage> {
  try {
    return (
      await api.post<ResponseMessage>(
        `/chat/messages/${messageId}/forward`,
        { recipientId },
      )
    ).data;
  } catch (error) {
    throw failure(error, "Não foi possível encaminhar a mensagem.");
  }
}

export async function getMessageInfo(
  messageId: string,
): Promise<MessageInfo> {
  try {
    return (
      await api.get<MessageInfo>(
        `/chat/messages/${messageId}/info`,
      )
    ).data;
  } catch (error) {
    throw failure(error, "Não foi possível consultar a mensagem.");
  }
}

export async function markMessagesRead(
  otherUserId: string,
  messageIds: string[],
): Promise<MessagesRead> {
  return (
    await api.post<MessagesRead>(`/chat/${otherUserId}/read`, {
      messageIds,
    })
  ).data;
}