import { api } from "../authentication/api";
import { compressImage } from "./compress";
import type {
  FeedComment,
  FeedItem,
  FeedPage,
  NewPost,
  TagOption,
} from "./types";

export async function getFeed(page = 0, size = 20): Promise<FeedPage> {
  const res = await api.get<FeedPage>("/feed", {
    params: { page, size },
  });
  return res.data;
}

export function publicUrl(key: string): string {
  const base = process.env.NEXT_PUBLIC_PUBLIC_BUCKET_URL ?? "";
  return `${base.replace(/\/$/, "")}/${key}`;
}

export async function getTags(): Promise<TagOption[]> {
  const res = await api.get<TagOption[]>("/feed/tags");
  return res.data;
}

export async function getPost(postId: string): Promise<FeedItem> {
  const res = await api.get<FeedItem>(`/feed/posts/${postId}`);
  return res.data;
}

/**
 * Cria o post e depois envia as imagens.
 * Se uma imagem falhar o post já existe, por isso não lançamos erro
 * (senão a pessoa tentava outra vez e ficava com o post duplicado):
 * devolvemos mediaFailed para o ecrã avisar.
 */
export async function createPost(
  post: NewPost,
  media: File[] = [],
): Promise<{ postId: string; mediaFailed: boolean }> {
  const res = await api.post<{ postId: string }>("/feed/posts", post);
  let mediaFailed = false;

  for (const original of media) {
    const file = await compressImage(original);
    const form = new FormData();
    form.append("file", file);
    try {
      await api.post(`/feed/posts/${res.data.postId}/media`, form);
    } catch {
      mediaFailed = true;
    }
  }

  return { postId: res.data.postId, mediaFailed };
}

export async function setLike(postId: string, liked: boolean): Promise<void> {
  if (liked) {
    await api.post(`/feed/posts/${postId}/like`);
  } else {
    await api.delete(`/feed/posts/${postId}/like`);
  }
}

export async function getComments(postId: string): Promise<FeedComment[]> {
  const res = await api.get<FeedComment[]>(`/feed/posts/${postId}/comments`);
  return res.data;
}

export async function addComment(postId: string, content: string): Promise<FeedComment> {
  const res = await api.post<FeedComment>(`/feed/posts/${postId}/comments`, { content });
  return res.data;
}

export async function deletePost(postId: string): Promise<void> {
  await api.delete(`/feed/posts/${postId}`);
}

export async function setArchived(postId: string, archived: boolean): Promise<void> {
  if (archived) {
    await api.post(`/feed/posts/${postId}/archive`);
  } else {
    await api.delete(`/feed/posts/${postId}/archive`);
  }
}

export async function getArchivedPosts(page = 0, size = 20): Promise<FeedItem[]> {
  const res = await api.get<FeedItem[]>("/users/me/posts/archived", {
    params: { page, size },
  });
  return res.data;
}

/** Mensagem de erro do backend ({ error }) ou a mensagem por omissão. */
export function apiError(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: { error?: string } } })?.response?.data;
  return data?.error ?? fallback;
}