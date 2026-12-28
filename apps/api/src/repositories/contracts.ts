/**
 * Persistence contracts.
 *
 * The services below never touch Prisma directly. They talk to these
 * interfaces, which keeps the compliance rules testable without a database and
 * makes the Postgres implementation swappable for the in-memory one used in
 * tests and demo mode.
 */

import type { ConsentState, MessageCategory } from "@nexoraflow/shared";

export type TemplateStatus =
  | "DRAFT"
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PAUSED";

export type QuietHours = {
  startHour: number;
  endHour: number;
  timezoneOffsetMinutes: number;
};

/** Everything evaluateSend() needs, loaded in one place. */
export type SendContext = {
  conversationId: string;
  workspaceId: string;
  contactId: string;
  contactPhone: string | null;
  accountRef: string | null;
  consentByCategory: Record<MessageCategory, ConsentState>;
  suppressed: boolean;
  lastInboundAt: Date | null;
  sentInLast24h: number;
  maxPerContactPerDay: number;
  quietHours: QuietHours | null;
  humanTakeover: boolean;
  template: {
    id: string;
    name: string;
    status: TemplateStatus;
    category: MessageCategory;
    language: string;
    bodyText: string;
  } | null;
};

export type AuditEntry = {
  workspaceId: string | null;
  actorId: string | null;
  action: string;
  entityType?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
};

export type MessageView = {
  id: string;
  direction: "INBOUND" | "OUTBOUND";
  body: string | null;
  status: string;
  createdAt: Date;
  providerMessageId: string | null;
};

export type ConversationView = {
  id: string;
  contactId: string;
  contactName: string | null;
  contactPhone: string | null;
  status: string;
  aiHandled: boolean;
  unreadCount: number;
  lastMessageAt: Date;
};

export type ContactView = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  lifecycle: string;
  lastSeenAt: Date | null;
};

export type WorkspaceView = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  timezone: string;
  currency: string;
};

export type InboxRepository = {
  /** Returns null when the conversation does not belong to the workspace. */
  loadSendContext(input: {
    workspaceId: string;
    conversationId: string;
    templateId?: string | null;
    maxPerContactPerDay: number;
    now: Date;
  }): Promise<SendContext | null>;

  recordOutbound(input: {
    workspaceId: string;
    conversationId: string;
    body: string;
    templateId?: string | null;
    providerMessageId: string | null;
    status: "SENT" | "QUEUED" | "FAILED";
    sentByUserId: string | null;
    meta?: Record<string, unknown>;
  }): Promise<{ id: string }>;

  markConversationActivity(conversationId: string, at: Date): Promise<void>;

  listConversations(workspaceId: string, limit: number): Promise<ConversationView[]>;

  listMessages(
    workspaceId: string,
    conversationId: string,
    limit: number,
  ): Promise<MessageView[] | null>;

  listContacts(
    workspaceId: string,
    input: { search?: string; limit: number },
  ): Promise<ContactView[]>;

  createContact(input: {
    workspaceId: string;
    name?: string | null;
    phone?: string | null;
    email?: string | null;
    source?: string | null;
  }): Promise<ContactView>;

  getWorkspace(workspaceId: string): Promise<WorkspaceView | null>;

  countContacts(workspaceId: string): Promise<number>;

  recordAudit(entry: AuditEntry): Promise<void>;
};

export type InboundIngest = {
  accountPhoneNumberId: string;
  providerMessageId: string;
  from: string;
  contactName?: string | null;
  body: string | null;
  type: string;
  occurredAt: Date;
};

export type WebhookRepository = {
  /** Workspace that owns a WhatsApp phone number id, or null if unknown. */
  resolveWorkspaceByPhoneNumberId(
    accountPhoneNumberId: string,
  ): Promise<{ workspaceId: string; accountId: string } | null>;

  findMessageByProviderId(
    workspaceId: string,
    providerMessageId: string,
  ): Promise<{ id: string } | null>;

  ingestInbound(
    workspaceId: string,
    accountId: string,
    inbound: InboundIngest,
  ): Promise<{ conversationId: string; messageId: string; duplicate: boolean }>;

  applyDeliveryStatus(
    workspaceId: string,
    providerMessageId: string,
    status: "sent" | "delivered" | "read" | "failed",
  ): Promise<void>;
};

export type AuthenticatedUser = {
  userId: string;
  workspaceId: string;
  role: string;
  email: string;
  name: string;
};

export type AuthRepository = {
  findUserForLogin(
    email: string,
  ): Promise<{
    id: string;
    email: string;
    name: string;
    passwordHash: string;
    memberships: Array<{ workspaceId: string; role: string }>;
  } | null>;

  createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ip: string | null;
    userAgent: string | null;
  }): Promise<void>;

  isSessionActive(tokenHash: string, now: Date): Promise<boolean>;

  revokeSession(tokenHash: string): Promise<void>;

  touchLastLogin(userId: string, at: Date): Promise<void>;
};
