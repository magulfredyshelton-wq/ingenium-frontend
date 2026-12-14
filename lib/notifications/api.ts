import { api } from "../authentication/api";

export type NotificationType =
  | "MESSAGE"
  | "POST"
  | "LIKE"
  | "COMMENT"
  | "FOLLOW"
  | "APPLICATION"
  | "APPLICATION_UPDATE";

export type AppNotification = {
  id: string;
  type: NotificationType;
  actorId: string | null;
  postId: string | null;
  roomId: string | null;
  text: string;
  read: boolean;
  createdAt: string;
};

export async function getNotifications(
  page = 0,
  size = 30,
): Promise<AppNotification[]> {
  const res = await api.get<AppNotification[]>("/notifications", {
    params: { page, size },
  });
  return res.data;
}

export async function getUnreadCount(): Promise<number> {
  const res = await api.get<{ count: number }>("/notifications/unread-count");
  return res.data.count;
}

export async function markRead(id: string): Promise<void> {
  await api.post(`/notifications/${id}/read`);
}

export async function markAllRead(): Promise<void> {
  await api.post("/notifications/read-all");
}

export async function markChatRead(otherUserId: string): Promise<void> {
  await api.post(`/notifications/read-chat/${otherUserId}`);
}

/** Para onde leva cada tipo de notificação. */
export function notificationHref(n: AppNotification): string {
  switch (n.type) {
    case "MESSAGE":
      return n.actorId ? `/chat/${n.actorId}` : "/chat";
    case "FOLLOW":
      return n.actorId ? `/profile/${n.actorId}` : "/profile";
    case "APPLICATION":
      return n.postId ? `/applications/job/${n.postId}` : "/applications";
    case "APPLICATION_UPDATE":
      return "/applications";
    default:
      return n.postId ? `/post/${n.postId}` : "/home";
  }
}
