/**
 * In-memory persistence used by tests and by `npm run dev:api` when no
 * DATABASE_URL is configured. It implements the same contracts as the Postgres
 * repository, so the compliance behaviour under test is the behaviour shipped.
 */

import bcrypt from "bcryptjs";
import type { ConsentState, MessageCategory } from "@nexoraflow/shared";
import type {
  AuditEntry,
  ContactView,
  ConversationView,
  InboxRepository,
  MessageView,
  SendContext,
  WebhookRepository,
  WorkspaceView,
} from "./contracts";

export type MemorySeed = {
  workspaceId?: string;
  workspaceName?: string;
  conversationId?: string;
  contactId?: string;
  contactPhone?: string | null;
  consent?: Partial<Record<MessageCategory, ConsentState>>;
  suppressed?: boolean;
  lastInboundAt?: Date | null;
  sentInLast24h?: number;
  humanTakeover?: boolean;
  aiHandled?: boolean;
  accountRef?: string | null;
  template?: {
    id: string;
    name: string;
    status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "PAUSED";
    category: MessageCategory;
    language?: string;
    bodyText?: string;
  } | null;
};

type StoredMessage = MessageView & { conversationId: string; templateId: string | null };

export class MemoryRepository implements InboxRepository, WebhookRepository {
  readonly audits: AuditEntry[] = [];
  readonly messages: StoredMessage[] = [];
  readonly contacts: ContactView[] = [];
  readonly conversations: ConversationView[] = [];
  readonly accounts = new Map<string, { workspaceId: string; accountId: string }>();

  private template: MemorySeed["template"];
  private readonly workspaceId: string;
  private readonly conversationId: string;
  private readonly contactId: string;
  private contactPhone: string | null;
  private consent: Record<MessageCategory, ConsentState>;
  private suppressed: boolean;
  private lastInboundAt: Date | null;
  private sentInLast24h: number;
  private humanTakeover: boolean;
  private accountRef: string | null;
  private seq = 0;

  constructor(seed: MemorySeed = {}) {
    this.workspaceId = seed.workspaceId ?? "ws_demo";
    this.conversationId = seed.conversationId ?? "conv_demo";
    this.contactId = seed.contactId ?? "contact_demo";
    this.contactPhone = seed.contactPhone === undefined ? "+923001234567" : seed.contactPhone;
    this.consent = {
      MARKETING: seed.consent?.MARKETING ?? "UNKNOWN",
      UTILITY: seed.consent?.UTILITY ?? "OPTED_IN",
      AUTHENTICATION: seed.consent?.AUTHENTICATION ?? "OPTED_IN",
      SERVICE: seed.consent?.SERVICE ?? "OPTED_IN",
    };
    this.suppressed = seed.suppressed ?? false;
    this.lastInboundAt = seed.lastInboundAt ?? null;
    this.sentInLast24h = seed.sentInLast24h ?? 0;
    this.humanTakeover = seed.humanTakeover ?? false;
    this.accountRef = seed.accountRef === undefined ? "demo-account" : seed.accountRef;
    this.template = seed.template ?? null;

    this.conversations.push({
      id: this.conversationId,
      contactId: this.contactId,
      contactName: "Demo Contact",
      contactPhone: this.contactPhone,
      status: "OPEN",
      aiHandled: seed.aiHandled ?? false,
      unreadCount: 0,
      lastMessageAt: new Date("2026-01-01T00:00:00.000Z"),
    });
  }

  async loadSendContext(input: {
    workspaceId: string;
    conversationId: string;
  }): Promise<SendContext | null> {
    if (input.workspaceId !== this.workspaceId) return null;
    if (input.conversationId !== this.conversationId) return null;

    return {
      conversationId: this.conversationId,
      workspaceId: this.workspaceId,
      contactId: this.contactId,
      contactPhone: this.contactPhone,
      accountRef: this.accountRef,
      consentByCategory: { ...this.consent },
      suppressed: this.suppressed,
      lastInboundAt: this.lastInboundAt,
      sentInLast24h: this.sentInLast24h,
      maxPerContactPerDay: 25,
      quietHours: null,
      humanTakeover: this.humanTakeover,
      template: this.template
        ? {
            id: this.template.id,
            name: this.template.name,
            status: this.template.status,
            category: this.template.category,
            language: this.template.language ?? "en",
            bodyText: this.template.bodyText ?? "Hello {{1}}",
          }
        : null,
    };
  }

  async recordOutbound(input: {
    conversationId: string;
    body: string;
    templateId?: string | null;
    providerMessageId: string | null;
    status: "SENT" | "QUEUED" | "FAILED";
  }): Promise<{ id: string }> {
    this.seq += 1;
    const id = `msg_${this.seq}`;
    this.messages.push({
      id,
      conversationId: input.conversationId,
      templateId: input.templateId ?? null,
      direction: "OUTBOUND",
      body: input.body,
      status: input.status,
      createdAt: new Date(),
      providerMessageId: input.providerMessageId,
    });
    return { id };
  }

  async markConversationActivity(conversationId: string, at: Date): Promise<void> {
    const conversation = this.conversations.find((c) => c.id === conversationId);
    if (conversation) conversation.lastMessageAt = at;
  }

  async listConversations(): Promise<ConversationView[]> {
    return [...this.conversations];
  }

  async listMessages(
    workspaceId: string,
    conversationId: string,
  ): Promise<MessageView[] | null> {
    if (workspaceId !== this.workspaceId) return null;
    if (conversationId !== this.conversationId) return null;
    return this.messages
      .filter((m) => m.conversationId === conversationId)
      .map(({ conversationId: _ignored, templateId: _t, ...view }) => view);
  }

  async listContacts(): Promise<ContactView[]> {
    return [...this.contacts];
  }

  async createContact(input: {
    name?: string | null;
    phone?: string | null;
    email?: string | null;
  }): Promise<ContactView> {
    this.seq += 1;
    const contact: ContactView = {
      id: `contact_${this.seq}`,
      name: input.name ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      lifecycle: "LEAD",
      lastSeenAt: null,
    };
    this.contacts.push(contact);
    return contact;
  }

  async getWorkspace(workspaceId: string): Promise<WorkspaceView | null> {
    if (workspaceId !== this.workspaceId) return null;
    return {
      id: this.workspaceId,
      name: "Demo Workspace",
      slug: "demo",
      plan: "GROWTH",
      timezone: "Asia/Karachi",
      currency: "USD",
    };
  }

  async countContacts(): Promise<number> {
    return this.contacts.length;
  }

  async recordAudit(entry: AuditEntry): Promise<void> {
    this.audits.push(entry);
  }

  // --- webhook contract -----------------------------------------------------

  registerAccount(phoneNumberId: string, accountId = "wa_demo"): void {
    this.accounts.set(phoneNumberId, { workspaceId: this.workspaceId, accountId });
  }

  async resolveWorkspaceByPhoneNumberId(
    accountPhoneNumberId: string,
  ): Promise<{ workspaceId: string; accountId: string } | null> {
    return this.accounts.get(accountPhoneNumberId) ?? null;
  }

  async findMessageByProviderId(
    workspaceId: string,
    providerMessageId: string,
  ): Promise<{ id: string } | null> {
    if (workspaceId !== this.workspaceId) return null;
    const found = this.messages.find((m) => m.providerMessageId === providerMessageId);
    return found ? { id: found.id } : null;
  }

  async ingestInbound(
    workspaceId: string,
    _accountId: string,
    inbound: {
      providerMessageId: string;
      from: string;
      contactName?: string | null;
      body: string | null;
      occurredAt: Date;
    },
  ): Promise<{ conversationId: string; messageId: string; duplicate: boolean }> {
    if (workspaceId !== this.workspaceId) {
      return { conversationId: "", messageId: "", duplicate: false };
    }

    const existing = await this.findMessageByProviderId(workspaceId, inbound.providerMessageId);
    if (existing) {
      return { conversationId: this.conversationId, messageId: existing.id, duplicate: true };
    }

    this.seq += 1;
    const messageId = `in_${this.seq}`;
    this.messages.push({
      id: messageId,
      conversationId: this.conversationId,
      templateId: null,
      direction: "INBOUND",
      body: inbound.body,
      status: "RECEIVED",
      createdAt: inbound.occurredAt,
      providerMessageId: inbound.providerMessageId,
    });

    this.lastInboundAt = inbound.occurredAt;
    this.contactPhone = inbound.from;
    return { conversationId: this.conversationId, messageId, duplicate: false };
  }

  async applyDeliveryStatus(
    _workspaceId: string,
    providerMessageId: string,
    status: "sent" | "delivered" | "read" | "failed",
  ): Promise<void> {
    const message = this.messages.find((m) => m.providerMessageId === providerMessageId);
    if (!message) return;
    message.status = status.toUpperCase();
  }

  // --- test helpers ---------------------------------------------------------

  setSuppressed(value: boolean): void {
    this.suppressed = value;
  }

  setConsent(category: MessageCategory, value: ConsentState): void {
    this.consent[category] = value;
  }

  setLastInboundAt(value: Date | null): void {
    this.lastInboundAt = value;
  }

  setSentInLast24h(value: number): void {
    this.sentInLast24h = value;
  }

  setHumanTakeover(value: boolean): void {
    this.humanTakeover = value;
  }

  setTemplate(template: MemorySeed["template"]): void {
    this.template = template;
  }
}

export async function seedMemoryUser(): Promise<{
  passwordHash: string;
  email: string;
}> {
  const passwordHash = await bcrypt.hash("demo-password", 4);
  return { passwordHash, email: "owner@konnektly.test" };
}
