/**
 * Response shapes returned by apps/api. Dates arrive as ISO strings because
 * JSON has no date type; adapters convert them at the edge.
 */

export type ConversationDTO = {
  id: string;
  contactId: string;
  contactName: string | null;
  contactPhone: string | null;
  status: string;
  aiHandled: boolean;
  unreadCount: number;
  lastMessageAt: string;
};

export type MessageDTO = {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  body: string | null;
  status: string;
  createdAt: string;
  providerMessageId: string | null;
};

export type ContactDTO = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  lifecycle: string;
  lastSeenAt: string | null;
};

export type WorkspaceDTO = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  timezone: string;
  currency: string;
};

export type SessionUserDTO = {
  userId: string;
  workspaceId: string;
  role: string;
  email: string;
  name: string;
};

export type LoginResponse = {
  token: string;
  expiresAt: string;
  user: SessionUserDTO;
};

export type SendResponse = {
  messageId: string;
  providerMessageId: string | null;
  demo: boolean;
};

export type ApiFailure = {
  error: string;
  code?: string;
  reason?: string;
};
