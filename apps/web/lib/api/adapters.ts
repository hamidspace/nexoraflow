import type { ContactDTO, ConversationDTO, MessageDTO, WorkspaceDTO } from "@/lib/api/types";
import type { DemoContact, DemoConversation, DemoMessage } from "@/lib/demo/data";

/**
 * Adapters between the API view models and the shapes the existing workspace
 * components already render. Keeping the mapping here means the UI layer did
 * not need to be rewritten when the data source became real.
 */

const TONES = ["indigo", "teal", "amber", "rose", "violet"] as const;

const toneFor = (seed: string): string => {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 9973;
  return TONES[hash % TONES.length];
};

const CONVERSATION_STATUS = new Set(["OPEN", "PENDING", "RESOLVED", "SNOOZED"]);
const LIFECYCLE = new Set(["SUBSCRIBER", "LEAD", "MQL", "SQL", "OPPORTUNITY", "CUSTOMER", "CHURNED"]);

const messageStatus = (status: string): DemoMessage["status"] => {
  switch (status.toUpperCase()) {
    case "READ":
      return "read";
    case "DELIVERED":
      return "delivered";
    case "FAILED":
      return "failed";
    default:
      return "sent";
  }
};

const toDemoMessage = (message: MessageDTO): DemoMessage => ({
  id: message.id,
  direction: message.direction === "INBOUND" ? "inbound" : "outbound",
  body: message.body ?? "",
  at: message.createdAt,
  status: messageStatus(message.status),
  author: message.direction === "INBOUND" ? "customer" : "agent",
});

/** Minutes left in the 24-hour customer service window, or null when it is closed. */
const serviceWindow = (messages: DemoMessage[]): number | null => {
  const lastInbound = [...messages].reverse().find((m) => m.direction === "inbound");
  if (!lastInbound) return null;
  const elapsedMinutes = (Date.now() - new Date(lastInbound.at).getTime()) / 60000;
  const remaining = 24 * 60 - elapsedMinutes;
  return remaining > 0 ? Math.round(remaining) : null;
};

export const toDemoConversation = (
  conversation: ConversationDTO,
  messages: MessageDTO[] = [],
): DemoConversation => {
  const history = [...messages].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
  const mapped = history.map(toDemoMessage);
  const last = mapped[mapped.length - 1];
  const status = CONVERSATION_STATUS.has(conversation.status)
    ? (conversation.status as DemoConversation["status"])
    : "OPEN";

  return {
    id: conversation.id,
    contactId: conversation.contactId,
    contactName: conversation.contactName ?? conversation.contactPhone ?? "Unknown contact",
    avatarTone: toneFor(conversation.contactId),
    status,
    priority: conversation.unreadCount >= 3 ? "URGENT" : conversation.unreadCount >= 1 ? "HIGH" : "NORMAL",
    channel: "WHATSAPP",
    assignee: null,
    aiHandled: conversation.aiHandled,
    unread: conversation.unreadCount,
    lastAt: conversation.lastMessageAt,
    lastSnippet: last?.body ?? "No messages yet",
    serviceWindowMinutes: serviceWindow(mapped),
    messages: mapped,
    aiSuggestion: "",
    aiConfidence: 0,
  };
};

const CONSENT_BY_LIFECYCLE: Record<string, DemoContact["consent"]> = {
  SUBSCRIBER: "OPTED_IN",
  LEAD: "UNKNOWN",
  MQL: "UNKNOWN",
  SQL: "OPTED_IN",
  OPPORTUNITY: "OPTED_IN",
  CUSTOMER: "OPTED_IN",
  CHURNED: "UNKNOWN",
};

export const toDemoContact = (contact: ContactDTO): DemoContact => {
  const lifecycle = LIFECYCLE.has(contact.lifecycle)
    ? (contact.lifecycle as DemoContact["lifecycle"])
    : "LEAD";

  return {
    id: contact.id,
    name: contact.name ?? contact.phone ?? "Unnamed contact",
    phone: contact.phone ?? "-",
    company: "",
    country: "",
    lifecycle,
    consent: CONSENT_BY_LIFECYCLE[lifecycle] ?? "UNKNOWN",
    consentSource: "api",
    score: 0,
    lastSeen: contact.lastSeenAt ?? new Date(0).toISOString(),
    tags: [],
  };
};

export type WorkspaceSummary = {
  id: string;
  name: string;
  slug: string;
  plan: string;
  timezone: string;
  currency: string;
};

export const toWorkspaceSummary = (workspace: WorkspaceDTO): WorkspaceSummary => ({
  id: workspace.id,
  name: workspace.name,
  slug: workspace.slug,
  plan: workspace.plan,
  timezone: workspace.timezone,
  currency: workspace.currency,
});
