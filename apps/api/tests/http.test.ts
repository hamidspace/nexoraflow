import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { DemoTransport } from "@nexoraflow/shared";
import { loadConfig } from "../src/config";
import { createApp } from "../src/http/app";
import { MemoryRepository } from "../src/repositories/memory";
import { MemoryAuthRepository } from "../src/repositories/memory-auth";
import { computeSignatureForTest } from "./helpers/signature";

const APP_SECRET = "integration-app-secret";

let server: Server;
let baseUrl: string;
let repo: MemoryRepository;

beforeAll(async () => {
  const config = loadConfig({
    ...process.env,
    NODE_ENV: "test",
    AUTH_SECRET: "test-secret-value-that-is-long-enough-32",
    WHATSAPP_APP_SECRET: APP_SECRET,
    WHATSAPP_VERIFY_TOKEN: "verify-me",
    WHATSAPP_DEMO_MODE: "true",
  });

  repo = new MemoryRepository({ lastInboundAt: new Date() });
  repo.registerAccount("demo-phone-number-id");

  const authRepo = await MemoryAuthRepository.create();

  const app = createApp({
    config,
    inbox: repo,
    webhook: repo,
    authRepo,
    transport: new DemoTransport(),
  });

  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });

  const address = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  // fetch keeps sockets alive; drop them so the suite can exit promptly.
  server.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

async function signIn(): Promise<string> {
  const response = await fetch(`${baseUrl}/v1/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "owner@konnektly.test", password: "demo-password" }),
  });
  expect(response.status).toBe(200);
  const body = (await response.json()) as { token: string };
  return body.token;
}

describe("api surface", () => {
  it("reports health without leaking configuration", async () => {
    const response = await fetch(`${baseUrl}/health`);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.demo).toBe(true);
    expect(JSON.stringify(body)).not.toContain(APP_SECRET);
  });

  it("rejects unauthenticated access to the inbox", async () => {
    const response = await fetch(`${baseUrl}/v1/conversations`);
    expect(response.status).toBe(401);
  });

  it("rejects a wrong password without revealing which factor failed", async () => {
    const response = await fetch(`${baseUrl}/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "owner@konnektly.test", password: "wrong-password" }),
    });

    expect(response.status).toBe(401);
    const body = (await response.json()) as { error: string };
    expect(body.error).toBe("invalid_credentials");
  });

  it("lists conversations for the authenticated workspace", async () => {
    const token = await signIn();
    const response = await fetch(`${baseUrl}/v1/conversations`, {
      headers: { authorization: `Bearer ${token}` },
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { conversations: unknown[] };
    expect(body.conversations).toHaveLength(1);
  });

  it("returns a policy verdict instead of sending unconsented marketing", async () => {
    const token = await signIn();
    const response = await fetch(`${baseUrl}/v1/conversations/conv_demo/messages`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        intent: "FREEFORM",
        category: "MARKETING",
        body: "Limited time offer",
      }),
    });

    expect(response.status).toBe(422);
    const body = (await response.json()) as { code: string; error: string };
    expect(body.error).toBe("send_blocked_by_policy");
    expect(body.code).toBe("MISSING_MARKETING_CONSENT");
  });

  it("completes the Meta subscription challenge with the right token", async () => {
    const url = `${baseUrl}/webhooks/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345`;
    const response = await fetch(url);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("12345");
  });

  it("rejects an unsigned webhook delivery", async () => {
    const response = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ entry: [] }),
    });

    expect(response.status).toBe(401);
  });

  it("accepts a signed webhook delivery and ingests the message", async () => {
    const payload = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              field: "messages",
              value: {
                metadata: { phone_number_id: "demo-phone-number-id" },
                messages: [
                  {
                    from: "923001234567",
                    id: "wamid.http.1",
                    timestamp: "1767225600",
                    type: "text",
                    text: { body: "signed inbound" },
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    const raw = Buffer.from(payload);
    const response = await fetch(`${baseUrl}/webhooks/whatsapp`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-hub-signature-256": computeSignatureForTest(APP_SECRET, raw),
      },
      body: raw,
    });

    expect(response.status).toBe(200);
    const body = (await response.json()) as { messages: number };
    expect(body.messages).toBe(1);
    expect(repo.messages.some((m) => m.body === "signed inbound")).toBe(true);
  });
});
