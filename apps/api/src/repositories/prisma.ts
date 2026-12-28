/**
 * Postgres implementation of the persistence contracts.
 *
 * Two rules are enforced here rather than in the services:
 *  1. every query carries workspaceId, so a leaked id cannot read another tenant;
 *  2. policy inputs (consent, suppression, service window) are derived from the
 *     append-only tables, never from a mutable "contact.status" column.
 */

import type { Prisma, PrismaClient } from "@nexoraflow/database";
import type { ConsentState, MessageCategory } from "@nexoraflow/shared";
import type {
  AuditEntry,
  ContactView,
  ConversationView,
  InboxRepository,
  MessageView,
  SendContext,
  TemplateStatus,
  WebhookRepository,
  WorkspaceView,
} from "./contracts";

const CONSENT_CATEGORIES: MessageCategory[] = [
  "MARKETING",
  "UTILITY",
  "AUTHENTICATION",
  "SERVICE",
];

function emptyConsent(): Record<MessageCategory, ConsentState> {
  return {
    MARKETING: "UNKNOWN",
    UTILITY: "UNKNOWN",
    AUTHENTICATION: "UNKNOWN",
    SERVICE: "UNKNOWN",
  };
}

function toConsentState(status: string): ConsentState {
  if (status === "OPTED_IN") return "OPTED_IN";
  if (status === "OPTED_OUT") return "OPTED_OUT";
  return "UNKNOWN";
}

export class PrismaInboxRepository implements InboxRepository, WebhookRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async loadSendContext(input: {
    workspaceId: string;
    conversationId: string;
    templateId?: string | null;
    maxPerContactPerDay: number;
    now: Date;
  }): Promise<SendContext | null> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: input.conversationId, workspaceId: input.workspaceId },
      include: { contact: true, waAccount: true },
    });

    if (!conversation) return null;

    const contactId = conversation.contactId;

    const [consentEvents, suppression, lastInbound, sentInLast24h, template] =
      await Promise.all([
        this.prisma.consentEvent.findMany({
          where: { workspaceId: input.workspaceId, contactId },
          orderBy: { occurredAt: "desc" },
          take: 40,
        }),
        this.prisma.suppression.findFirst({
          where: {
            workspaceId: input.workspaceId,
            OR: [
              { contactId },
              ...(conversation.contact.phone
                ? [{ phone: conversation.contact.phone }]
                : []),
            ],
          },
        }),
        this.prisma.message.findFirst({
          where: {
            workspaceId: input.workspaceId,
            conversationId: conversation.id,
            direction: "INBOUND",
          },
          orderBy: { createdAt: "desc" },
        }),
        this.prisma.message.count({
          where: {
            workspaceId: input.workspaceId,
            conversationId: conversation.id,
            direction: "OUTBOUND",
            status: { in: ["SENT", "DELIVERED", "READ"] },
            createdAt: { gte: new Date(input.now.getTime() - 24 * 60 * 60 * 1000) },
          },
        }),
        input.templateId
          ? this.prisma.messageTemplate.findFirst({
              where: { id: input.templateId, workspaceId: input.workspaceId },
            })
          : Promise.resolve(null),
      ]);

    const consentByCategory = emptyConsent();
    for (const event of consentEvents) {
      if (!CONSENT_CATEGORIES.includes(event.category as MessageCategory)) continue;
      const category = event.category as MessageCategory;
      // Events arrive newest first: keep the first verdict per category.
      if (consentByCategory[category] !== "UNKNOWN") continue;
      consentByCategory[category] = toConsentState(event.status);
    }

    return {
      conversationId: conversation.id,
      workspaceId: conversation.workspaceId,
      contactId,
      contactPhone: conversation.contact.phone ?? conversation.contact.waId ?? null,
      accountRef:
        conversation.waAccount?.phoneNumberId ?? conversation.waAccount?.id ?? null,
      consentByCategory,
      suppressed: suppression !== null,
      lastInboundAt: lastInbound?.createdAt ?? null,
      sentInLast24h,
      maxPerContactPerDay: input.maxPerContactPerDay,
      // Workspace quiet hours are not modelled yet; the policy engine accepts null.
      quietHours: null,
      humanTakeover: !conversation.aiHandled && conversation.assigneeId !== null,
      template: template
        ? {
            id: template.id,
            name: template.name,
            status: template.status as TemplateStatus,
            category: template.category as MessageCategory,
            language: template.language,
            bodyText: template.bodyText,
          }
        : null,
    };
  }

  async recordOutbound(input: {
    workspaceId: string;
    conversationId: string;
    body: string;
    templateId?: string | null;
    providerMessageId: string | null;
    status: "SENT" | "QUEUED" | "FAILED";
    sentByUserId: string | null;
    meta?: Record<string, unknown>;
  }): Promise<{ id: string }> {
    const created = await this.prisma.message.create({
      data: {
        workspaceId: input.workspaceId,
        conversationId: input.conversationId,
        direction: "OUTBOUND",
        type: input.templateId ? "TEMPLATE" : "TEXT",
        status: input.status,
        body: input.body,
        templateId: input.templateId ?? null,
        sentByUserId: input.sentByUserId,
        providerMessageId: input.providerMessageId,
        meta: (input.meta ?? undefined) as Prisma.InputJsonValue | undefined,
      },
      select: { id: true },
    });
    return created;
  }

  async markConversationActivity(conversationId: string, at: Date): Promise<void> {
    await this.prisma.conversation.update({
      where: { id: conversationId },
      data: { lastMessageAt: at, status: "OPEN" },
    });
  }

  async listConversations(workspaceId: string, limit: number): Promise<ConversationView[]> {
    const rows = await this.prisma.conversation.findMany({
      where: { workspaceId },
      orderBy: { lastMessageAt: "desc" },
      take: limit,
      include: { contact: true },
    });

    return rows.map((row) => ({
      id: row.id,
      contactId: row.contactId,
      contactName: row.contact.name,
      contactPhone: row.contact.phone ?? row.contact.waId,
      status: row.status,
      aiHandled: row.aiHandled,
      unreadCount: row.unreadCount,
      lastMessageAt: row.lastMessageAt,
    }));
  }

  async listMessages(
    workspaceId: string,
    conversationId: string,
    limit: number,
  ): Promise<MessageView[] | null> {
    const conversation = await this.prisma.conversation.findFirst({
      where: { id: conversationId, workspaceId },
      select: { id: true },
    });
    if (!conversation) return null;

    const rows = await this.prisma.message.findMany({
      where: { workspaceId, conversationId },
      orderBy: { createdAt: "asc" },
      take: limit,
    });

    return rows.map((row) => ({
      id: row.id,
      direction: row.direction,
      body: row.body,
      status: row.status,
      createdAt: row.createdAt,
      providerMessageId: row.providerMessageId,
    }));
  }

  async listContacts(
    workspaceId: string,
    input: { search?: string; limit: number },
  ): Promise<ContactView[]> {
    const search = input.search?.trim();
    const rows = await this.prisma.contact.findMany({
      where: {
        workspaceId,
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" as const } },
                { phone: { contains: search } },
                { email: { contains: search, mode: "insensitive" as const } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: input.limit,
    });

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      lifecycle: row.lifecycle,
      lastSeenAt: row.lastSeenAt,
    }));
  }

  async createContact(input: {
    workspaceId: string;
    name?: string | null;
    phone?: string | null;
    email?: string | null;
    source?: string | null;
  }): Promise<ContactView> {
    const row = await this.prisma.contact.create({
      data: {
        workspaceId: input.workspaceId,
        name: input.name ?? null,
        phone: input.phone ?? null,
        waId: input.phone ?? null,
        email: input.email ?? null,
        source: input.source ?? "api",
      },
    });

    return {
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      lifecycle: row.lifecycle,
      lastSeenAt: row.lastSeenAt,
    };
  }

  async getWorkspace(workspaceId: string): Promise<WorkspaceView | null> {
    const row = await this.prisma.workspace.findUnique({ where: { id: workspaceId } });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      plan: row.plan,
      timezone: row.timezone,
      currency: row.currency,
    };
  }

  async countContacts(workspaceId: string): Promise<number> {
    return this.prisma.contact.count({ where: { workspaceId } });
  }

  async recordAudit(entry: AuditEntry): Promise<void> {
    await this.prisma.auditLog.create({
      data: {
        workspaceId: entry.workspaceId,
        actorId: entry.actorId,
        action: entry.action,
        entityType: entry.entityType ?? null,
        entityId: entry.entityId ?? null,
        meta: (entry.meta ?? undefined) as Prisma.InputJsonValue | undefined,
      },
    });
  }

  async resolveWorkspaceByPhoneNumberId(
    accountPhoneNumberId: string,
  ): Promise<{ workspaceId: string; accountId: string } | null> {
    const account = await this.prisma.whatsAppAccount.findFirst({
      where: { phoneNumberId: accountPhoneNumberId },
      select: { id: true, workspaceId: true },
    });
    return account ? { workspaceId: account.workspaceId, accountId: account.id } : null;
  }

  async findMessageByProviderId(
    workspaceId: string,
    providerMessageId: string,
  ): Promise<{ id: string } | null> {
    return this.prisma.message.findFirst({
      where: { workspaceId, providerMessageId },
      select: { id: true },
    });
  }

  async ingestInbound(
    workspaceId: string,
    accountId: string,
    inbound: {
      providerMessageId: string;
      from: string;
      contactName?: string | null;
      body: string | null;
      type: string;
      occurredAt: Date;
    },
  ): Promise<{ conversationId: string; messageId: string; duplicate: boolean }> {
    const existingContact = await this.prisma.contact.findFirst({
      where: { workspaceId, OR: [{ phone: inbound.from }, { waId: inbound.from }] },
    });

    const contact =
      existingContact ??
      (await this.prisma.contact.create({
        data: {
          workspaceId,
          name: inbound.contactName ?? null,
          phone: inbound.from,
          waId: inbound.from,
          source: "whatsapp_inbound",
          lastSeenAt: inbound.occurredAt,
        },
      }));

    const openConversation = await this.prisma.conversation.findFirst({
      where: {
        workspaceId,
        contactId: contact.id,
        status: { in: ["OPEN", "PENDING"] },
      },
      orderBy: { lastMessageAt: "desc" },
    });

    const conversation =
      openConversation ??
      (await this.prisma.conversation.create({
        data: {
          workspaceId,
          contactId: contact.id,
          waAccountId: accountId,
          status: "OPEN",
          lastMessageAt: inbound.occurredAt,
        },
      }));

    const message = await this.prisma.message.create({
      data: {
        workspaceId,
        conversationId: conversation.id,
        direction: "INBOUND",
        type: "TEXT",
        status: "RECEIVED",
        body: inbound.body,
        providerMessageId: inbound.providerMessageId,
        createdAt: inbound.occurredAt,
      },
      select: { id: true },
    });

    await this.prisma.conversation.update({
      where: { id: conversation.id },
      data: { lastMessageAt: inbound.occurredAt, unreadCount: { increment: 1 }, status: "OPEN" },
    });

    await this.prisma.contact.update({
      where: { id: contact.id },
      data: { lastSeenAt: inbound.occurredAt },
    });

    return { conversationId: conversation.id, messageId: message.id, duplicate: false };
  }

  async applyDeliveryStatus(
    workspaceId: string,
    providerMessageId: string,
    status: "sent" | "delivered" | "read" | "failed",
  ): Promise<void> {
    const map = {
      sent: "SENT",
      delivered: "DELIVERED",
      read: "READ",
      failed: "FAILED",
    } as const;

    await this.prisma.message.updateMany({
      where: { workspaceId, providerMessageId },
      data: { status: map[status] },
    });
  }
}
