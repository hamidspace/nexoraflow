/**
 * Idempotent development seed.
 *
 * Creates one workspace (KONNEKTLY demo tenant) with a connected WhatsApp number,
 * an approved utility template, a marketing template pending review, contacts with
 * explicit consent records, an inbound conversation, an AI agent and a workflow.
 *
 * Runs with `npm run db:seed -w @nexoraflow/database`.
 * Never run this against a production database: the demo password is public.
 */

import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const OWNER_EMAIL = process.env.SEED_OWNER_EMAIL || "owner@konnektly.test";
const OWNER_PASSWORD = process.env.SEED_OWNER_PASSWORD || "demo-password";
const SLUG = "konnektly-demo";

const hoursAgo = (n: number) => new Date(Date.now() - n * 60 * 60 * 1000);

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(OWNER_PASSWORD, 10);

  const owner = await prisma.user.upsert({
    where: { email: OWNER_EMAIL },
    update: {},
    create: {
      email: OWNER_EMAIL,
      name: "Muhammad Hamid",
      passwordHash,
      locale: "en",
      timezone: "Asia/Karachi",
      emailVerifiedAt: hoursAgo(72),
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { slug: SLUG },
    update: {},
    create: {
      name: "Konnektly Demo",
      slug: SLUG,
      ownerId: owner.id,
      plan: "GROWTH",
      currency: "USD",
      timezone: "Asia/Karachi",
      brandColor: "#128C7E",
      status: "ACTIVE",
      trialEndsAt: hoursAgo(-24 * 10),
    },
  });

  await prisma.membership.upsert({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: owner.id } },
    update: { role: "OWNER", status: "ACTIVE" },
    create: {
      workspaceId: workspace.id,
      userId: owner.id,
      role: "OWNER",
      status: "ACTIVE",
    },
  });

  const subscription = await prisma.subscription.findFirst({
    where: { workspaceId: workspace.id },
  });
  if (!subscription) {
    await prisma.subscription.create({
      data: {
        workspaceId: workspace.id,
        plan: "GROWTH",
        status: "TRIALING",
        seats: 3,
        periodStart: hoursAgo(24 * 5),
        periodEnd: hoursAgo(-24 * 9),
      },
    });
  }

  const account = await prisma.whatsAppAccount.upsert({
    where: { workspaceId_phoneNumberId: { workspaceId: workspace.id, phoneNumberId: "demo-phone-number-id" } },
    update: {},
    create: {
      workspaceId: workspace.id,
      wabaId: "demo-waba-id",
      phoneNumberId: "demo-phone-number-id",
      displayNumber: "+92 300 1234567",
      verifiedName: "Konnektly Demo",
      status: "CONNECTED",
      qualityRating: "GREEN",
      messagingLimitTier: "TIER_1K",
      isDemo: true,
      lastSyncedAt: hoursAgo(1),
    },
  });

  const utilityTemplate = await prisma.messageTemplate.upsert({
    where: { workspaceId_name_language: { workspaceId: workspace.id, name: "order_update", language: "en" } },
    update: {},
    create: {
      workspaceId: workspace.id,
      waAccountId: account.id,
      name: "order_update",
      category: "UTILITY",
      language: "en",
      status: "APPROVED",
      bodyText: "Hi {{1}}, your order {{2}} is on the way and arrives {{3}}.",
      providerTemplateId: "demo-tpl-order-update",
    },
  });

  await prisma.messageTemplate.upsert({
    where: { workspaceId_name_language: { workspaceId: workspace.id, name: "eid_offer", language: "en" } },
    update: {},
    create: {
      workspaceId: workspace.id,
      waAccountId: account.id,
      name: "eid_offer",
      category: "MARKETING",
      language: "en",
      status: "PENDING",
      bodyText: "{{1}}, our seasonal offer ends soon. Reply STOP to opt out.",
    },
  });

  const contactSeeds = [
    {
      waId: "923001234567",
      name: "Ayesha Khan",
      email: "ayesha@example.com",
      lifecycle: "LEAD" as const,
      consent: "OPTED_IN" as const,
      inboundBody: "Salam, do you deliver to Johar Town?",
    },
    {
      waId: "923009876543",
      name: "Bilal Ahmed",
      email: "bilal@example.com",
      lifecycle: "CUSTOMER" as const,
      consent: "OPTED_OUT" as const,
      inboundBody: "Please stop sending promotions.",
    },
    {
      waId: "923005554433",
      name: "Sana Malik",
      email: "sana@example.com",
      lifecycle: "MQL" as const,
      consent: "UNKNOWN" as const,
      inboundBody: null,
    },
  ];

  for (const seed of contactSeeds) {
    const contact = await prisma.contact.upsert({
      where: { workspaceId_waId: { workspaceId: workspace.id, waId: seed.waId } },
      update: {},
      create: {
        workspaceId: workspace.id,
        waId: seed.waId,
        name: seed.name,
        phone: `+${seed.waId}`,
        email: seed.email,
        countryCode: "PK",
        locale: "en",
        lifecycle: seed.lifecycle,
        source: "WHATSAPP",
        lastSeenAt: hoursAgo(2),
      },
    });

    const existingConsent = await prisma.consentEvent.findFirst({
      where: { contactId: contact.id, category: "MARKETING" },
    });
    if (!existingConsent) {
      await prisma.consentEvent.create({
        data: {
          workspaceId: workspace.id,
          contactId: contact.id,
          category: "MARKETING",
          status: seed.consent,
          source: "seed",
          proof: "Seeded development record",
          occurredAt: hoursAgo(48),
        },
      });
      await prisma.consentEvent.create({
        data: {
          workspaceId: workspace.id,
          contactId: contact.id,
          category: "SERVICE",
          status: "OPTED_IN",
          source: "inbound_message",
          proof: "Contact initiated the conversation",
          occurredAt: hoursAgo(48),
        },
      });
    }

    if (seed.inboundBody) {
      const existingConversation = await prisma.conversation.findFirst({
        where: { workspaceId: workspace.id, contactId: contact.id },
      });

      const conversation =
        existingConversation ??
        (await prisma.conversation.create({
          data: {
            workspaceId: workspace.id,
            contactId: contact.id,
            waAccountId: account.id,
            channel: "WHATSAPP",
            status: seed.consent === "OPTED_OUT" ? "RESOLVED" : "OPEN",
            priority: "NORMAL",
            aiHandled: false,
            unreadCount: 1,
            lastMessageAt: hoursAgo(2),
          },
        }));

      const alreadySeeded = await prisma.message.findFirst({
        where: { conversationId: conversation.id, providerMessageId: `seed-${seed.waId}-1` },
      });
      if (!alreadySeeded) {
        await prisma.message.create({
          data: {
            workspaceId: workspace.id,
            conversationId: conversation.id,
            direction: "INBOUND",
            type: "TEXT",
            status: "RECEIVED",
            body: seed.inboundBody,
            providerMessageId: `seed-${seed.waId}-1`,
            createdAt: hoursAgo(2),
          },
        });
      }
    }
  }

  const pipeline = await prisma.pipeline.findFirst({ where: { workspaceId: workspace.id } });
  const defaultPipeline =
    pipeline ??
    (await prisma.pipeline.create({
      data: { workspaceId: workspace.id, name: "Sales pipeline", isDefault: true },
    }));

  const stageSeeds = [
    { name: "New lead", position: 1, probability: 10 },
    { name: "Qualified", position: 2, probability: 35 },
    { name: "Proposal sent", position: 3, probability: 60 },
    { name: "Won", position: 4, probability: 100, isWon: true },
  ];

  for (const stage of stageSeeds) {
    const existing = await prisma.stage.findFirst({
      where: { pipelineId: defaultPipeline.id, name: stage.name },
    });
    if (!existing) {
      await prisma.stage.create({
        data: {
          pipelineId: defaultPipeline.id,
          name: stage.name,
          position: stage.position,
          probability: stage.probability,
          isWon: stage.isWon ?? false,
        },
      });
    }
  }

  const agent = await prisma.aiAgent.findFirst({ where: { workspaceId: workspace.id, name: "Support copilot" } });
  if (!agent) {
    await prisma.aiAgent.create({
      data: {
        workspaceId: workspace.id,
        name: "Support copilot",
        type: "SUPPORT",
        description: "Answers delivery and order questions, escalates anything about refunds.",
        systemPrompt:
          "You are the Konnektly support copilot. Answer only from the workspace knowledge base. Never invent order status. Escalate refunds and complaints to a human.",
        provider: "openai",
        model: "gpt-4o-mini",
        language: "en",
        tone: "helpful",
        confidenceThreshold: 0.65,
        tools: ["search_orders", "handoff_to_human"],
        escalation: { onKeywords: ["refund", "complaint"], onLowConfidence: true },
        isActive: true,
        maxTurns: 8,
      },
    });
  }

  const workflow = await prisma.workflow.findFirst({ where: { workspaceId: workspace.id, name: "New lead routing" } });
  if (!workflow) {
    await prisma.workflow.create({
      data: {
        workspaceId: workspace.id,
        name: "New lead routing",
        description: "Tags a new inbound lead and starts the qualification agent.",
        status: "DRAFT",
        triggerType: "message.received",
        graph: {
          nodes: [
            { id: "start", kind: "trigger" },
            { id: "tag", kind: "action", action: "add_tag", config: { tag: "new-lead" } },
            { id: "end", kind: "end" },
          ],
          edges: [
            { from: "start", to: "tag" },
            { from: "tag", to: "end" },
          ],
        },
      },
    });
  }

  console.log(`Seeded demo tenant ${SLUG} (owner ${OWNER_EMAIL}, template ${utilityTemplate.name}).`);
  console.log("Sign in with the seeded password only in local development.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
