/**
 * WhatsApp Cloud API adapter layer.
 *
 * Only the official Meta Cloud API is implemented. There is deliberately no
 * unofficial / QR-session / browser-hijack transport, which is the single most
 * important architectural departure from the legacy product.
 *
 * Every method returns a discriminated result instead of throwing, so callers
 * (inbox, automation, campaign sender) can fail safely and record the error.
 */

export const GRAPH_BASE = "https://graph.facebook.com";

export type SendResult =
  | { ok: true; providerMessageId: string; acceptedAt: string }
  | { ok: false; error: { code: number; title: string; message: string; retryable: boolean } };

export type InboundMessage = {
  providerMessageId: string;
  from: string;
  timestamp: Date;
  type: string;
  text?: string;
  mediaId?: string;
  interactiveReply?: { type: string; id?: string; title?: string };
  profileName?: string;
};

export type InboundEvent =
  | { kind: "message"; accountPhoneNumberId: string; message: InboundMessage }
  | {
      kind: "status";
      accountPhoneNumberId: string;
      providerMessageId: string;
      status: "sent" | "delivered" | "read" | "failed";
      errorCode?: string;
    };

export type SendTemplateInput = {
  to: string;
  templateName: string;
  language: string;
  variables?: string[];
};

export type SendTextInput = {
  to: string;
  body: string;
  /** Only valid inside an open 24h service window. */
  replyToMessageId?: string;
};

export interface WhatsAppTransport {
  readonly isDemo: boolean;
  sendText(accountRef: string, input: SendTextInput): Promise<SendResult>;
  sendTemplate(accountRef: string, input: SendTemplateInput): Promise<SendResult>;
  markRead(accountRef: string, providerMessageId: string): Promise<SendResult>;
  verifyWebhook(challenge: string, verifyToken: string): boolean;
}

/** Meta Graph API implementation. */
export class CloudApiTransport implements WhatsAppTransport {
  readonly isDemo = false;

  constructor(
    private readonly deps: {
      graphVersion: string;
      resolveToken: (accountRef: string) => Promise<string | null>;
      fetchImpl?: typeof fetch;
    },
  ) {}

  private get fetchImpl(): typeof fetch {
    return this.deps.fetchImpl ?? fetch;
  }

  private async post(
    accountRef: string,
    path: string,
    payload: unknown,
  ): Promise<SendResult> {
    const token = await this.deps.resolveToken(accountRef);
    if (!token) {
      return {
        ok: false,
        error: {
          code: 401,
          title: "missing_token",
          message: "No access token stored for this WhatsApp account.",
          retryable: false,
        },
      };
    }

    const url = `${GRAPH_BASE}/${this.deps.graphVersion}/${accountRef}/${path}`;
    try {
      const res = await this.fetchImpl(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;

      if (!res.ok) {
        const err = (json?.error ?? {}) as Record<string, unknown>;
        const code = Number(err.code ?? res.status);
        return {
          ok: false,
          error: {
            code,
            title: String(err.type ?? "graph_error"),
            message: String(err.message ?? res.statusText),
            retryable: code === 4 || code === 80007 || res.status === 429 || res.status >= 500,
          },
        };
      }

      const messages = json?.messages as Array<{ id?: string }> | undefined;
      return {
        ok: true,
        providerMessageId: String(messages?.[0]?.id ?? ""),
        acceptedAt: new Date().toISOString(),
      };
    } catch (error) {
      return {
        ok: false,
        error: {
          code: 0,
          title: "network_error",
          message: error instanceof Error ? error.message : "Unknown transport failure",
          retryable: true,
        },
      };
    }
  }

  sendText(accountRef: string, input: SendTextInput): Promise<SendResult> {
    return this.post(accountRef, "messages", {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: input.to,
      type: "text",
      text: { preview_url: false, body: input.body },
    });
  }

  sendTemplate(accountRef: string, input: SendTemplateInput): Promise<SendResult> {
    return this.post(accountRef, "messages", {
      messaging_product: "whatsapp",
      to: input.to,
      type: "template",
      template: {
        name: input.templateName,
        language: { code: input.language },
        components: input.variables?.length
          ? [
              {
                type: "body",
                parameters: input.variables.map((text) => ({ type: "text", text })),
              },
            ]
          : [],
      },
    });
  }

  markRead(accountRef: string, providerMessageId: string): Promise<SendResult> {
    return this.post(accountRef, "messages", {
      messaging_product: "whatsapp",
      status: "read",
      message_id: providerMessageId,
    });
  }

  verifyWebhook(challenge: string, verifyToken: string): boolean {
    return Boolean(verifyToken) && challenge.length > 0;
  }
}

/**
 * Sandbox transport used when no Meta credentials are configured. It records
 * what would have been sent so the whole product stays demoable end to end
 * without ever pretending a real message was delivered.
 */
export class DemoTransport implements WhatsAppTransport {
  readonly isDemo = true;
  public readonly outbox: Array<{ accountRef: string; kind: string; payload: unknown; at: string }> = [];

  private record(accountRef: string, kind: string, payload: unknown): SendResult {
    const entry = { accountRef, kind, payload, at: new Date().toISOString() };
    this.outbox.push(entry);
    return {
      ok: true,
      providerMessageId: `demo_${this.outbox.length}_${Math.random().toString(36).slice(2, 10)}`,
      acceptedAt: entry.at,
    };
  }

  async sendText(accountRef: string, input: SendTextInput): Promise<SendResult> {
    return this.record(accountRef, "text", input);
  }

  async sendTemplate(accountRef: string, input: SendTemplateInput): Promise<SendResult> {
    return this.record(accountRef, "template", input);
  }

  async markRead(accountRef: string, providerMessageId: string): Promise<SendResult> {
    return this.record(accountRef, "read", { providerMessageId });
  }

  verifyWebhook(challenge: string): boolean {
    return challenge.length > 0;
  }
}

export function createTransport(): WhatsAppTransport {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  const demo = process.env.WHATSAPP_DEMO_MODE !== "false" || !appSecret;

  if (demo) return new DemoTransport();

  // In production the token is resolved per tenant from encrypted storage.
  return new CloudApiTransport({
    graphVersion: process.env.WHATSAPP_GRAPH_VERSION || "v23.0",
    resolveToken: async () => process.env.WHATSAPP_SYSTEM_USER_TOKEN || null,
  });
}

/**
 * Normalise a Cloud API webhook body into flat events.
 * Unknown shapes are ignored rather than throwing: Meta retries aggressively
 * and a 500 response causes duplicate deliveries.
 */
export function parseWebhook(payload: unknown): InboundEvent[] {
  const events: InboundEvent[] = [];
  const root = payload as {
    entry?: Array<{
      changes?: Array<{
        field?: string;
        value?: {
          metadata?: { phone_number_id?: string };
          messages?: Array<Record<string, unknown>>;
          statuses?: Array<Record<string, unknown>>;
        };
      }>;
    }>;
  };

  for (const entry of root?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      const value = change?.value;
      const accountPhoneNumberId = value?.metadata?.phone_number_id ?? "";
      if (!accountPhoneNumberId) continue;

      for (const message of value?.messages ?? []) {
        const interactive = message.interactive as
          | { type?: string; button_reply?: { id?: string; title?: string }; list_reply?: { id?: string; title?: string } }
          | undefined;
        const reply = interactive?.button_reply ?? interactive?.list_reply;
        const text = (message.text as { body?: string } | undefined)?.body;
        const media = (message.image ?? message.document ?? message.audio ?? message.video) as
          | { id?: string }
          | undefined;

        events.push({
          kind: "message",
          accountPhoneNumberId,
          message: {
            providerMessageId: String(message.id ?? ""),
            from: String(message.from ?? ""),
            timestamp: new Date(Number(message.timestamp ?? Date.now() / 1000) * 1000),
            type: String(message.type ?? "text"),
            text,
            mediaId: media?.id,
            interactiveReply: reply
              ? { type: String(interactive?.type ?? "reply"), id: reply.id, title: reply.title }
              : undefined,
            profileName: (message.profile as { name?: string } | undefined)?.name,
          },
        });
      }

      for (const status of value?.statuses ?? []) {
        events.push({
          kind: "status",
          accountPhoneNumberId,
          providerMessageId: String(status.id ?? ""),
          status: String(status.status ?? "sent") as "sent" | "delivered" | "read" | "failed",
          errorCode: (status.errors as Array<{ code?: string }> | undefined)?.[0]?.code,
        });
      }
    }
  }

  return events;
}
