/**
 * Outbound message orchestration.
 *
 * Every send path (inbox reply, campaign, automation, AI agent) funnels through
 * sendOutboundMessage(). The policy verdict is evaluated first and a blocked
 * send is never delivered and never persisted as SENT, so an operator cannot
 * accidentally bypass consent by hitting a different endpoint.
 */

import {
  evaluateSend,
  type MessageCategory,
  type PolicyDecision,
  type SendIntent,
  type WhatsAppTransport,
} from "@nexoraflow/shared";
import type { InboxRepository } from "../repositories/contracts";

export class PolicyRejection extends Error {
  readonly decision: PolicyDecision;

  constructor(decision: PolicyDecision) {
    super(decision.reason);
    this.name = "PolicyRejection";
    this.decision = decision;
  }
}

export class SendFailure extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = "SendFailure";
  }
}

export class ConversationNotFound extends Error {
  constructor() {
    super("Conversation not found in this workspace.");
    this.name = "ConversationNotFound";
  }
}

export type SendOutboundInput = {
  workspaceId: string;
  conversationId: string;
  actorUserId: string | null;
  intent: SendIntent;
  category: MessageCategory;
  body?: string;
  templateId?: string | null;
  variables?: string[];
};

export type SendOutboundResult = {
  messageId: string;
  providerMessageId: string | null;
  decision: PolicyDecision;
  demo: boolean;
};

export type SendDeps = {
  repo: InboxRepository;
  transport: WhatsAppTransport;
  now?: () => Date;
  maxPerContactPerDay: number;
  /** Fallback rate per template when the workspace has not configured one. */
  templateLanguage?: string;
};

const PLACEHOLDER = /\{\{\s*\d+\s*\}\}/g;

function templateVariablesResolved(bodyText: string, variables: string[]): boolean {
  const placeholders = bodyText.match(PLACEHOLDER) ?? [];
  if (placeholders.length === 0) return true;

  // Meta rejects a send whose parameter count does not match the approved body,
  // and rejects blank parameters, so both checks belong before the transport call.
  const indexes = new Set(placeholders.map((token) => token.replace(/[^0-9]/g, "")));
  if (variables.length !== indexes.size) return false;

  return variables.every((value) => value.trim().length > 0);
}

export async function sendOutboundMessage(
  deps: SendDeps,
  input: SendOutboundInput,
): Promise<SendOutboundResult> {
  const now = deps.now ? deps.now() : new Date();

  const context = await deps.repo.loadSendContext({
    workspaceId: input.workspaceId,
    conversationId: input.conversationId,
    templateId: input.templateId ?? null,
    maxPerContactPerDay: deps.maxPerContactPerDay,
    now,
  });

  if (!context) throw new ConversationNotFound();

  const wantsTemplate = input.intent === "TEMPLATE";
  if (wantsTemplate && !context.template) {
    throw new SendFailure("Template not found in this workspace.", "TEMPLATE_NOT_FOUND");
  }

  const variables = input.variables ?? [];
  const body = (input.body ?? "").trim();

  if (!wantsTemplate && body.length === 0) {
    throw new SendFailure("Message body is required.", "EMPTY_BODY");
  }

  const decision = evaluateSend({
    intent: input.intent,
    category: input.category,
    consent: context.consentByCategory[input.category] ?? "UNKNOWN",
    suppressed: context.suppressed,
    template: context.template
      ? {
          id: context.template.id,
          status: context.template.status,
          category: context.template.category,
          variablesResolved: templateVariablesResolved(
            context.template.bodyText,
            variables,
          ),
        }
      : undefined,
    lastInboundAt: context.lastInboundAt,
    now,
    quietHours: context.quietHours,
    sentInWindow: context.sentInLast24h,
    maxPerWindow: context.maxPerContactPerDay,
    humanTakeover: context.humanTakeover,
  });

  if (!decision.allowed) {
    await deps.repo.recordAudit({
      workspaceId: input.workspaceId,
      actorId: input.actorUserId,
      action: "message.blocked",
      entityType: "Conversation",
      entityId: input.conversationId,
      meta: { code: decision.code, reason: decision.reason, category: input.category },
    });
    throw new PolicyRejection(decision);
  }

  if (!context.contactPhone) {
    throw new SendFailure(
      "Contact has no WhatsApp number on file.",
      "MISSING_RECIPIENT",
    );
  }

  const accountRef = context.accountRef ?? "demo";

  const sendResult = wantsTemplate
    ? await deps.transport.sendTemplate(accountRef, {
        to: context.contactPhone,
        templateName: context.template!.name,
        language: context.template!.language || deps.templateLanguage || "en",
        variables,
      })
    : await deps.transport.sendText(accountRef, {
        to: context.contactPhone,
        body,
      });

  if (!sendResult.ok) {
    await deps.repo.recordOutbound({
      workspaceId: input.workspaceId,
      conversationId: input.conversationId,
      body,
      templateId: input.templateId ?? null,
      providerMessageId: null,
      status: "FAILED",
      sentByUserId: input.actorUserId,
      meta: { error: sendResult.error.message, code: sendResult.error.code },
    });
    await deps.repo.recordAudit({
      workspaceId: input.workspaceId,
      actorId: input.actorUserId,
      action: "message.failed",
      entityType: "Conversation",
      entityId: input.conversationId,
      meta: { code: sendResult.error.code, message: sendResult.error.message },
    });
    throw new SendFailure(sendResult.error.message, "TRANSPORT_ERROR");
  }

  const persisted = await deps.repo.recordOutbound({
    workspaceId: input.workspaceId,
    conversationId: input.conversationId,
    body,
    templateId: input.templateId ?? null,
    providerMessageId: sendResult.providerMessageId,
    status: "SENT",
    sentByUserId: input.actorUserId,
    meta: { demo: deps.transport.isDemo, category: input.category, intent: input.intent },
  });

  await deps.repo.markConversationActivity(input.conversationId, now);

  await deps.repo.recordAudit({
    workspaceId: input.workspaceId,
    actorId: input.actorUserId,
    action: "message.sent",
    entityType: "Message",
    entityId: persisted.id,
    meta: { category: input.category, intent: input.intent, demo: deps.transport.isDemo },
  });

  return {
    messageId: persisted.id,
    providerMessageId: sendResult.providerMessageId,
    decision,
    demo: deps.transport.isDemo,
  };
}
