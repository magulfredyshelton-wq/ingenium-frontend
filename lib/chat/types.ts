export type UserType = "STUDENT" | "COMPANY";

export type MessageType = "TEXT" | "IMAGE" | "AUDIO" | "FILE" | "CALL";

export type Conversation = {
  roomId: string;
  otherUserId: string;
  otherUserName: string;
  otherUserType: UserType;
  lastMessage: string;
  lastMessageAt: string;
  otherUserAvatarUrl: string | null;
};

/** Uma linha do histórico de chamadas (GET /chat/calls). */
export type CallHistoryItem = {
  id: string;
  roomId: string;
  otherUserId: string;
  otherUserName: string;
  otherUserAvatarUrl: string | null;
  /** fui eu que liguei */
  outgoing: boolean;
  status: "ENDED" | "MISSED" | "REJECTED" | "";
  video: boolean;
  seconds: number;
  at: string;
};

export type ChatMessagePayLoad = {
  recipientId: string;
  message?: string | null;
  fileId?: string | null;
  replyToMessageId?: string | null;
};

export type Attachment = {
  fileId: string;
  name: string;
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  url: string;
};

export type MessageReply = {
  id: string;
  senderId: string;
  message: string | null;
  type: MessageType;
  attachmentName: string | null;
  deleted: boolean;
};

export type ResponseMessage = {
  id: string;
  roomId: string;
  senderId: string;
  sentAt: string;
  message: string | null;
  type: MessageType;
  attachment: Attachment | null;
  replyTo: MessageReply | null;
  readAt: string | null;
  deletedAt: string | null;
  forwarded: boolean;
};

export type MessageInfo = {
  id: string;
  senderId: string;
  sentAt: string;
  readAt: string | null;
  deletedAt: string | null;
  forwarded: boolean;
};

export type MessagesRead = {
  roomId: string | null;
  messageIds: string[];
  readerId: string;
  readAt: string;
};

export type ChatEvent =
  | { type: "MESSAGES_READ"; payload: MessagesRead }
  | { type: "MESSAGE_DELETED"; payload: { message: ResponseMessage } };

export type ChatActivityState = "TYPING" | "RECORDING" | "IDLE";

export type ChatActivity = {
  roomId: string;
  senderId: string;
  recipientId: string;
  state: ChatActivityState;
  sentAt: string;
  expiresInMs: number;
};

export type UserSummary = {
  id: string;
  name: string;
};

export type ChatFileResponse = {
  fileId: string;
  type: MessageType;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | null;
};