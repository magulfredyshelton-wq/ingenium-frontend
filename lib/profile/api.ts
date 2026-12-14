import axios from "axios";
import { api } from "../authentication/api";
import type { FeedItem } from "../feed/types";
import { compressImage } from "../feed/compress";

export type Contact = {
  phone: string | null;
  email: string | null;
  website: string | null;
  linkedin: string | null;
  github: string | null;
  location: string | null;
};

export type Profile = {
  id: string;
  username: string;
  type: "STUDENT" | "COMPANY" | "USER";
  /** só vem preenchido no próprio perfil */
  email: string | null;
  name: string;
  subtitle: string | null;
  avatarKey: string | null;
  courseId: string | null;
  courseName: string | null;
  fieldStudyName: string | null;
  activityAreaName: string | null;
  bio: string | null;
  contact: Contact;
  tags: { slug: string; name: string }[];
  postsCount: number;
  followersCount: number;
  followingCount: number;
  followedByMe: boolean;
};

export type UpdateProfileInput = {
  bio: string;
  phone: string;
  contactEmail: string;
  website: string;
  linkedin: string;
  github: string;
  location: string;
};

export async function getMyProfile(): Promise<Profile> {
  const res = await api.get<Profile>("/users/me");
  return res.data;
}

export async function getProfile(id: string): Promise<Profile> {
  const res = await api.get<Profile>(`/users/${id}`);
  return res.data;
}

export async function updateProfile(input: UpdateProfileInput): Promise<Profile> {
  try {
    const res = await api.put<Profile>("/users/me/profile", input);
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(
        err.response?.data?.error ?? "Não foi possível guardar o perfil.",
      );
    }
    throw new Error("Erro de ligação ao servidor");
  }
}

export async function setFollow(id: string, follow: boolean): Promise<void> {
  if (follow) {
    await api.post(`/users/${id}/follow`);
  } else {
    await api.delete(`/users/${id}/follow`);
  }
}

export async function getUserPosts(
  id: string,
  page = 0,
  size = 20,
): Promise<FeedItem[]> {
  const res = await api.get<FeedItem[]>(`/users/${id}/posts`, {
    params: { page, size },
  });
  return res.data;
}

export async function uploadAvatar(file: File): Promise<void> {
  const form = new FormData();
  form.append("file", await compressImage(file, 800));

  try {
    await api.post("/users/me/avatar", form);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(
        err.response?.data?.error ?? "Não foi possível enviar a foto.",
      );
    }
    throw new Error("Erro de ligação ao servidor");
  }
}

export async function removeAvatar(): Promise<void> {
  await api.delete("/users/me/avatar");
}

export async function updateTags(slugs: string[]): Promise<Profile> {
  try {
    const res = await api.put<Profile>("/users/me/tags", { slugs });
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      throw new Error(err.response?.data?.error ?? "Não foi possível guardar as hashtags.");
    }
    throw new Error("Erro de ligação ao servidor");
  }
}