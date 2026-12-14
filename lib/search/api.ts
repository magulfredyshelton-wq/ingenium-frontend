import { api } from "@/lib/authentication/api";
import type { FeedPage } from "@/lib/feed/types";

export type SearchAccount = {
  id: string;
  username: string;
  name: string;
  type: "STUDENT" | "COMPANY";
  avatarUrl: string | null;
};

export type AccountsPage = {
  items: SearchAccount[];
  page: number;
  size: number;
  hasMore: boolean;
};

export function normalizeUsername(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

export async function searchAccounts(
  username: string,
  page = 0,
  signal?: AbortSignal,
): Promise<AccountsPage> {
  const { data } = await api.get<AccountsPage>("/search/users", {
    params: {
      username: normalizeUsername(username),
      page,
      size: 20,
    },
    signal,
  });

  return data;
}

export async function getPostsByUsername(
  username: string,
  page = 0,
  signal?: AbortSignal,
): Promise<FeedPage> {
  const { data } = await api.get<FeedPage>("/search/posts", {
    params: {
      username: normalizeUsername(username),
      page,
      size: 20,
    },
    signal,
  });

  return data;
}