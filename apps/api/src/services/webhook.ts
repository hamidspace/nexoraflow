/**
 * Inbound WhatsApp Cloud API handling.
 *
 * Meta retries deliveries aggressively, so every ingest is keyed on the provider
 * message id. A repeat delivery is acknowledged, not duplicated, and never
 * re-triggers automations.
 */

import { parseWebhook } from "@nexoraflow/shared";
import type { WebhookRepository } from "../repositories/contracts";

export type IngestSummary = {
  messages: number;
  duplicates: number;
  statuses: number;
  ignored: number;
};

export async function ingestWebhook(
  repo: WebhookRepository,
  payload: unknown,
): Promise<IngestSummary> {
  const summary: IngestSummary = { messages: 0, duplicates: 0, statuses: 0, ignored: 0 };
  const events = parseWebhook(payload);

  for (const event of events) {
    const account = await repo.resolveWorkspaceByPhoneNumberId(event.accountPhoneNumberId);
    if (!account) {
      summary.ignored += 1;
      continue;
    }

    if (event.kind === "message") {
      const existing = await repo.findMessageByProviderId(
        account.workspaceId,
        event.message.providerMessageId,
      );
      if (existing) {
        summary.duplicates += 1;
        continue;
      }

      await repo.ingestInbound(account.workspaceId, account.accountId, {
        accountPhoneNumberId: event.accountPhoneNumberId,
        providerMessageId: event.message.providerMessageId,
        from: event.message.from,
        contactName: event.message.profileName ?? null,
        body: event.message.text ?? null,
        type: event.message.type,
        occurredAt: event.message.timestamp,
      });
      summary.messages += 1;
      continue;
    }

    await repo.applyDeliveryStatus(
      account.workspaceId,
      event.providerMessageId,
      event.status,
    );
    summary.statuses += 1;
  }

  return summary;
}
