import { describe, expect, it } from "vitest";
import { MemoryRepository } from "../src/repositories/memory";
import { ingestWebhook } from "../src/services/webhook";
import { verifySubscriptionChallenge, verifyWebhookSignature } from "../src/security/signature";
import { computeSignatureForTest } from "./helpers/signature";

const PHONE_NUMBER_ID = "demo-phone-number-id";

function messagePayload(id: string, body: string, timestamp = 1767225600) {
  return {
    object: "whatsapp_business_account",
    entry: [
      {
        id: "waba_1",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { phone_number_id: PHONE_NUMBER_ID },
              contacts: [{ profile: { name: "Ayesha" }, wa_id: "923001234567" }],
              messages: [
                {
                  from: "923001234567",
                  id,
                  timestamp: String(timestamp),
                  type: "text",
                  text: { body },
                  profile: { name: "Ayesha" },
                },
              ],
            },
          },
        ],
      },
    ],
  };
}

describe("ingestWebhook", () => {
  it("stores a first delivery exactly once", async () => {
    const repo = new MemoryRepository();
    repo.registerAccount(PHONE_NUMBER_ID);

    const summary = await ingestWebhook(repo, messagePayload("wamid.1", "Hi there"));

    expect(summary.messages).toBe(1);
    expect(summary.duplicates).toBe(0);
    expect(repo.messages).toHaveLength(1);
    expect(repo.messages[0]?.body).toBe("Hi there");
  });

  it("treats a Meta retry as a duplicate instead of a second message", async () => {
    const repo = new MemoryRepository();
    repo.registerAccount(PHONE_NUMBER_ID);

    await ingestWebhook(repo, messagePayload("wamid.1", "Hi there"));
    const retry = await ingestWebhook(repo, messagePayload("wamid.1", "Hi there"));

    expect(retry.messages).toBe(0);
    expect(retry.duplicates).toBe(1);
    expect(repo.messages).toHaveLength(1);
  });

  it("ignores traffic for a phone number id the platform does not own", async () => {
    const repo = new MemoryRepository();

    const summary = await ingestWebhook(repo, messagePayload("wamid.2", "spoofed"));

    expect(summary.ignored).toBe(1);
    expect(repo.messages).toHaveLength(0);
  });

  it("applies delivery status updates to the outbound message", async () => {
    const repo = new MemoryRepository();
    repo.registerAccount(PHONE_NUMBER_ID);

    await repo.recordOutbound({
      conversationId: "conv_demo",
      body: "outbound",
      providerMessageId: "wamid.out.1",
      status: "SENT",
    });

    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                metadata: { phone_number_id: PHONE_NUMBER_ID },
                statuses: [{ id: "wamid.out.1", status: "delivered" }],
              },
            },
          ],
        },
      ],
    };

    const summary = await ingestWebhook(repo, payload);

    expect(summary.statuses).toBe(1);
    expect(repo.messages[0]?.status).toBe("DELIVERED");
  });
});

describe("webhook signature", () => {
  const secret = "test-app-secret";
  const body = Buffer.from(JSON.stringify({ ping: "pong" }));

  it("accepts a correctly signed payload", () => {
    const header = computeSignatureForTest(secret, body);
    expect(verifyWebhookSignature({ appSecret: secret, rawBody: body, header })).toBe(true);
  });

  it("rejects a tampered body", () => {
    const header = computeSignatureForTest(secret, body);
    const tampered = Buffer.from(JSON.stringify({ ping: "evil" }));
    expect(verifyWebhookSignature({ appSecret: secret, rawBody: tampered, header })).toBe(false);
  });

  it("rejects a missing header", () => {
    expect(verifyWebhookSignature({ appSecret: secret, rawBody: body, header: null })).toBe(false);
  });

  it("only completes the subscription challenge with the configured token", () => {
    expect(
      verifySubscriptionChallenge({
        mode: "subscribe",
        token: "verify-me",
        expectedToken: "verify-me",
      }),
    ).toBe(true);

    expect(
      verifySubscriptionChallenge({
        mode: "subscribe",
        token: "guess",
        expectedToken: "verify-me",
      }),
    ).toBe(false);
  });
});
