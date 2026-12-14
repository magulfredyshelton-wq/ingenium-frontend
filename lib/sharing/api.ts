import { api } from "@/lib/authentication/api";

export type SharePerson = {
  id: string;
  name: string;
  username: string;
  avatarUrl: string | null;
};

export async function getFollowing(q: string, page: number) {
  const { data } = await api.get<{
    items: SharePerson[];
    hasMore: boolean;
  }>("/sharing/following", {
    params: { q, page },
  });
  return data;
}

export async function sharePost(postId: string, recipientIds: string[]) {
  const { data } = await api.post<{ sent: number }>(`/sharing/posts/${postId}`, {
    recipientIds,
  });
  return data;
}

export type ExternalChannel = "LINK" | "WHATSAPP" | "OTHER";

/** Regista a partilha fora da app (não bloqueia a partilha se falhar). */
export async function shareExternal(postId: string, channel: ExternalChannel) {
  try {
    await api.post(`/sharing/posts/${postId}/external`, { channel });
  } catch {
    /* só estatística */
  }
}

export function postLink(postId: string): string {
  return `${window.location.origin}/post/${postId}`;
}