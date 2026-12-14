import type { MessagesRead, ResponseMessage } from "./types";

export type MessagesByRoom = Record<string, ResponseMessage[]>;

export function mergeMessages(
  current: MessagesByRoom,
  incoming: ResponseMessage[],
  receipts: ReadonlyMap<string, string> = new Map(),
): MessagesByRoom {
  const next = { ...current };

  for (const message of incoming) {
    const room = next[message.roomId] ?? [];
    const previous = room.find((item) => item.id === message.id);

    const selected =
      previous?.deletedAt && !message.deletedAt
        ? previous
        : message;

    const readAt =
      previous?.readAt ??
      message.readAt ??
      receipts.get(message.id) ??
      null;

    let merged: ResponseMessage = {
      ...selected,
      readAt,
      forwarded: Boolean(previous?.forwarded || message.forwarded),
    };

    if (merged.deletedAt) {
      merged = {
        ...merged,
        message: null,
        attachment: null,
        replyTo: null,
      };
    } else if (
      previous?.replyTo?.deleted &&
      previous.replyTo.id === merged.replyTo?.id
    ) {
      merged = {
        ...merged,
        replyTo: previous.replyTo,
      };
    }

    next[message.roomId] = [
      ...room.filter((item) => item.id !== message.id),
      merged,
    ].sort(
      (a, b) =>
        a.sentAt.localeCompare(b.sentAt) ||
        a.id.localeCompare(b.id),
    );
  }

  const deleted = new Set(
    Object.values(next)
      .flat()
      .filter((message) => message.deletedAt)
      .map((message) => message.id),
  );

  for (const [roomId, messages] of Object.entries(next)) {
    next[roomId] = messages.map((message) =>
      message.replyTo && deleted.has(message.replyTo.id)
        ? {
            ...message,
            replyTo: {
              ...message.replyTo,
              message: null,
              attachmentName: null,
              deleted: true,
            },
          }
        : message,
    );
  }

  return next;
}

export function applyReadReceipt(
  current: MessagesByRoom,
  receipt: MessagesRead,
): MessagesByRoom {
  if (!receipt.roomId) return current;

  const ids = new Set(receipt.messageIds);
  const room = current[receipt.roomId];

  if (!room) return current;

  return {
    ...current,
    [receipt.roomId]: room.map((message) =>
      ids.has(message.id) && !message.readAt
        ? {
            ...message,
            readAt: receipt.readAt,
          }
        : message,
    ),
  };
}