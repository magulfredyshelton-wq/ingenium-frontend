import { api } from "../authentication/api";
import type { FeedItem, TagOption } from "../feed/types";

export type CommunityRole = "OWNER" | "ADMIN" | "MEMBER";

export type CommunitySummary = {
  id: string;
  name: string;
  description: string | null;
  membersCount: number;
  postsCount: number;
  myRole: CommunityRole | null;
  tags: TagOption[];
  matchingTags: number;
  createdAt: string;
};

export type Community = {
  id: string;
  name: string;
  description: string | null;
  rules: string | null;
  ownerId: string;
  ownerName: string;
  membersCount: number;
  postsCount: number;
  myRole: CommunityRole | null;
  tags: TagOption[];
  createdAt: string;
};

export type CommunityMember = {
  userId: string;
  name: string;
  username: string;
  avatarKey: string | null;
  role: CommunityRole;
  joinedAt: string;
};

export type CommunityInput = {
  name: string;
  description?: string;
  rules?: string;
  tags: string[];
};

type Page<T> = { items: T[]; hasMore: boolean };

export const ROLE_LABEL: Record<CommunityRole, string> = {
  OWNER: "Dono",
  ADMIN: "Admin",
  MEMBER: "Membro",
};

export async function listCommunities(
  scope: "mine" | "discover",
  q = "",
  page = 0,
): Promise<Page<CommunitySummary>> {
  const res = await api.get<Page<CommunitySummary>>("/communities", {
    params: { scope, q: q.trim() || undefined, page },
  });
  return res.data;
}

export async function getCommunity(id: string): Promise<Community> {
  const res = await api.get<Community>(`/communities/${id}`);
  return res.data;
}

export async function createCommunity(input: CommunityInput): Promise<Community> {
  const res = await api.post<Community>("/communities", input);
  return res.data;
}

export async function updateCommunity(id: string, input: CommunityInput): Promise<Community> {
  const res = await api.put<Community>(`/communities/${id}`, input);
  return res.data;
}

export async function deleteCommunity(id: string): Promise<void> {
  await api.delete(`/communities/${id}`);
}

export async function setMembership(id: string, join: boolean): Promise<void> {
  if (join) await api.post(`/communities/${id}/join`);
  else await api.delete(`/communities/${id}/join`);
}

export async function getMembers(id: string, q = "", page = 0): Promise<Page<CommunityMember>> {
  const res = await api.get<Page<CommunityMember>>(`/communities/${id}/members`, {
    params: { q: q.trim() || undefined, page },
  });
  return res.data;
}

export async function setMemberRole(
  id: string,
  userId: string,
  role: "ADMIN" | "MEMBER",
): Promise<void> {
  await api.put(`/communities/${id}/members/${userId}/role`, { role });
}

export async function removeMember(id: string, userId: string): Promise<void> {
  await api.delete(`/communities/${id}/members/${userId}`);
}

export async function transferCommunity(id: string, userId: string): Promise<void> {
  await api.post(`/communities/${id}/transfer/${userId}`);
}

export async function getCommunityPosts(id: string, page = 0): Promise<Page<FeedItem>> {
  const res = await api.get<Page<FeedItem>>(`/communities/${id}/posts`, {
    params: { page },
  });
  return res.data;
}

export async function removeCommunityPost(id: string, postId: string): Promise<void> {
  await api.delete(`/communities/${id}/posts/${postId}`);
}