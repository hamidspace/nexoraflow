import { describe, expect, it } from "vitest";
import { DemoTransport } from "@nexoraflow/shared";
import { MemoryRepository } from "../src/repositories/memory";
import {
  ConversationNotFound,
  PolicyRejection,
  sendOutboundMessage,
} from "../src/services/inbox";

const NOW = new Date("2026-03-02T10:00:00.000Z");

function deps(repo: MemoryRepository) {
  const transport = new DemoTransport();
  return {
    transport,
    send: (input: {
      intent: "FREEFORM" | "TEMPLATE";
      category: "MARKETING" | "UTILITY" | "AUTHENTICATION" | "SERVICE";
      body?: string;
      templateId?: string | null;
      variables?: string[];
    }) =>
      sendOutboundMessage(
        {
          repo,
          transport,
          now: () => NOW,
          maxPerContactPerDay: 25,
        },
        {
          workspaceId: "ws_demo",
          conversationId: "conv_demo",
          actorUserId: "user_demo",
          ...input,
        },
      ),
  };
}

describe("sendOutboundMessage", () => {
  it("sends a freeform reply inside the 24h service window", async () => {
    const repo = new MemoryRepository({
      lastInboundAt: new Date(NOW.getTime() - 60 * 60 * 1000),
      consent: { SERVICE: "OPTED_IN" },
    });
    const { send, transport } = deps(repo);

    const result = await send({
      intent: "FREEFORM",
      category: "SERVICE",
      body: "Thanks for reaching out, happy to help.",
    });

    expect(result.demo).toBe(true);
    expect(transport.outbox).toHaveLength(1);
    expect(repo.messages).toHaveLength(1);
    expect(repo.audits.map((a) => a.action)).toContain("message.sent");
  });

  it("blocks marketing to a contact without opt-in and persists nothing", async () => {
    const repo = new MemoryRepository({ lastInboundAt: NOW });
    const { send, transport } = deps(repo);

    await expect(
      send({ intent: "FREEFORM", category: "MARKETING", body: "Big sale" }),
    ).rejects.toBeInstanceOf(PolicyRejection);

    expect(transport.outbox).toHaveLength(0);
    expect(repo.messages).toHaveLength(0);
    expect(repo.audits.map((a) => a.action)).toEqual(["message.blocked"]);
  });

  it("blocks every category once the contact is suppressed", async () => {
    const repo = new MemoryRepository({ suppressed: true, lastInboundAt: NOW });
    const { send, transport } = deps(repo);

    const error = await send({
      intent: "FREEFORM",
      category: "SERVICE",
      body: "hello",
    }).catch((e) => e);

    expect(error).toBeInstanceOf(PolicyRejection);
    expect((error as PolicyRejection).decision.code).toBe("SUPPRESSED");
    expect(transport.outbox).toHaveLength(0);
  });

  it("requires an approved template outside the service window", async () => {
    const repo = new MemoryRepository({
      lastInboundAt: null,
      template: {
        id: "tpl_1",
        name: "order_update",
        status: "PENDING",
        category: "UTILITY",
        bodyText: "Order {{1}} shipped",
      },
    });
    const { send, transport } = deps(repo);

    const error = await send({
      intent: "TEMPLATE",
      category: "UTILITY",
      templateId: "tpl_1",
      variables: ["A-1"],
    }).catch((e) => e);

    expect(error).toBeInstanceOf(PolicyRejection);
    expect((error as PolicyRejection).decision.code).toBe("TEMPLATE_NOT_APPROVED");
    expect(transport.outbox).toHaveLength(0);
  });

  it("rejects a template whose variables are not filled", async () => {
    const repo = new MemoryRepository({
      template: {
        id: "tpl_1",
        name: "order_update",
        status: "APPROVED",
        category: "UTILITY",
        bodyText: "Order {{1}} shipped, arriving {{2}}",
      },
    });
    const { send } = deps(repo);

    const error = await send({
      intent: "TEMPLATE",
      category: "UTILITY",
      templateId: "tpl_1",
      variables: ["A-1"],
    }).catch((e) => e);

    expect(error).toBeInstanceOf(PolicyRejection);
    expect((error as PolicyRejection).decision.code).toBe("TEMPLATE_VARIABLES_UNRESOLVED");
  });

  it("honours the per-contact rate limit", async () => {
    const repo = new MemoryRepository({ lastInboundAt: NOW, sentInLast24h: 25 });
    const { send, transport } = deps(repo);

    const error = await send({
      intent: "FREEFORM",
      category: "SERVICE",
      body: "ping",
    }).catch((e) => e);

    expect(error).toBeInstanceOf(PolicyRejection);
    expect((error as PolicyRejection).decision.code).toBe("RATE_LIMIT");
    expect(transport.outbox).toHaveLength(0);
  });

  it("refuses to message a conversation owned by another workspace", async () => {
    const repo = new MemoryRepository();
    const transport = new DemoTransport();

    await expect(
      sendOutboundMessage(
        { repo, transport, now: () => NOW, maxPerContactPerDay: 25 },
        {
          workspaceId: "ws_other",
          conversationId: "conv_demo",
          actorUserId: "user_x",
          intent: "FREEFORM",
          category: "SERVICE",
          body: "should never send",
        },
      ),
    ).rejects.toBeInstanceOf(ConversationNotFound);

    expect(transport.outbox).toHaveLength(0);
  });
});
