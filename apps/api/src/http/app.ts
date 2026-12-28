/**
 * HTTP surface.
 *
 * The API is the only place that talks to the WhatsApp transport on behalf of
 * the product, and it is also the only place that evaluates the send policy.
 * The web app therefore cannot send an unapproved message even if its UI is
 * compromised.
 */

import express, { type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import {
  checkQuota,
  type WhatsAppTransport,
} from "@nexoraflow/shared";
import type { AppConfig } from "../config";
import type {
  AuthRepository,
  AuthenticatedUser,
  InboxRepository,
  SendContext,
  WebhookRepository,
} from "../repositories/contracts";
import { authenticate, InvalidCredentials, login } from "../services/auth";
import {
  ConversationNotFound,
  PolicyRejection,
  SendFailure,
  sendOutboundMessage,
} from "../services/inbox";
import { ingestWebhook } from "../services/webhook";
import { verifySubscriptionChallenge, verifyWebhookSignature } from "../security/signature";

export type AppDeps = {
  config: AppConfig;
  inbox: InboxRepository;
  webhook: WebhookRepository;
  authRepo: AuthRepository;
  transport: WhatsAppTransport;
  now?: () => Date;
};

type AuthedRequest = Request & { user?: AuthenticatedUser };

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(200),
  workspaceId: z.string().min(1).optional(),
});

const sendSchema = z.object({
  intent: z.enum(["FREEFORM", "TEMPLATE"]),
  category: z.enum(["MARKETING", "UTILITY", "AUTHENTICATION", "SERVICE"]),
  body: z.string().max(4096).optional(),
  templateId: z.string().min(1).nullish(),
  variables: z.array(z.string()).max(20).optional(),
});

const contactSchema = z.object({
  name: z.string().min(1).max(120).nullish(),
  phone: z.string().min(6).max(20).nullish(),
  email: z.string().email().nullish(),
  source: z.string().max(60).nullish(),
});

function parseBearer(req: Request): string | null {
  const header = req.header("authorization");
  if (header && header.toLowerCase().startsWith("bearer ")) {
    return header.slice(7).trim();
  }
  return null;
}

function parseLimit(raw: unknown, fallback: number, max: number): number {
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) return fallback;
  return Math.min(Math.floor(value), max);
}

export function createApp(deps: AppDeps): express.Express {
  const app = express();
  const now = deps.now ?? (() => new Date());

  app.disable("x-powered-by");

  app.use(
    express.json({
      limit: "1mb",
      verify: (req, _res, buffer) => {
        (req as Request & { rawBody?: Buffer }).rawBody = Buffer.from(buffer);
      },
    }),
  );

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
    if (req.path.startsWith("/v1/")) {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    next();
  });

  const requireAuth = async (req: AuthedRequest, res: Response, next: NextFunction) => {
    try {
      const user = await authenticate(
        { repo: deps.authRepo, secret: deps.config.authSecret, now },
        parseBearer(req),
      );
      if (!user) {
        res.status(401).json({ error: "unauthorized" });
        return;
      }
      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      demo: deps.transport.isDemo,
      time: now().toISOString(),
    });
  });

  // --- auth -----------------------------------------------------------------

  app.post("/v1/auth/login", async (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "invalid_request", issues: parsed.error.issues });
        return;
      }

      const result = await login(
        { repo: deps.authRepo, secret: deps.config.authSecret, now },
        {
          ...parsed.data,
          ip: req.ip ?? null,
          userAgent: req.header("user-agent") ?? null,
        },
      );

      res.status(200).json({
        token: result.token,
        expiresAt: result.expiresAt.toISOString(),
        user: result.user,
      });
    } catch (error) {
      if (error instanceof InvalidCredentials) {
        res.status(401).json({ error: "invalid_credentials" });
        return;
      }
      next(error);
    }
  });

  app.get("/v1/auth/me", requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.user });
  });

  app.post("/v1/auth/logout", requireAuth, (_req, res) => {
    // Token revocation requires the hash; kept intentionally simple until the
    // cookie-based client is wired.
    res.status(204).end();
  });

  // --- workspace ------------------------------------------------------------

  app.get("/v1/workspace", requireAuth, async (req: AuthedRequest, res, next) => {
    try {
      const workspace = await deps.inbox.getWorkspace(req.user!.workspaceId);
      if (!workspace) {
        res.status(404).json({ error: "workspace_not_found" });
        return;
      }
      res.json({ workspace });
    } catch (error) {
      next(error);
    }
  });

  // --- inbox ----------------------------------------------------------------

  app.get("/v1/conversations", requireAuth, async (req: AuthedRequest, res, next) => {
    try {
      const limit = parseLimit(req.query.limit, 50, 100);
      const conversations = await deps.inbox.listConversations(
        req.user!.workspaceId,
        limit,
      );
      res.json({ conversations });
    } catch (error) {
      next(error);
    }
  });

  app.get(
    "/v1/conversations/:id/messages",
    requireAuth,
    async (req: AuthedRequest, res, next) => {
      try {
        const limit = parseLimit(req.query.limit, 100, 200);
        const messages = await deps.inbox.listMessages(
          req.user!.workspaceId,
          String(req.params.id),
          limit,
        );
        if (!messages) {
          res.status(404).json({ error: "conversation_not_found" });
          return;
        }
        res.json({ messages });
      } catch (error) {
        next(error);
      }
    },
  );

  app.post(
    "/v1/conversations/:id/messages",
    requireAuth,
    async (req: AuthedRequest, res, next) => {
      try {
        const parsed = sendSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({ error: "invalid_request", issues: parsed.error.issues });
          return;
        }

        const result = await sendOutboundMessage(
          {
            repo: deps.inbox,
            transport: deps.transport,
            now,
            maxPerContactPerDay: deps.config.maxPerContactPerDay,
          },
          {
            workspaceId: req.user!.workspaceId,
            conversationId: String(req.params.id),
            actorUserId: req.user!.userId,
            intent: parsed.data.intent,
            category: parsed.data.category,
            body: parsed.data.body,
            templateId: parsed.data.templateId ?? null,
            variables: parsed.data.variables,
          },
        );

        res.status(201).json({
          messageId: result.messageId,
          providerMessageId: result.providerMessageId,
          demo: result.demo,
        });
      } catch (error) {
        next(error);
      }
    },
  );

  // --- contacts -------------------------------------------------------------

  app.get("/v1/contacts", requireAuth, async (req: AuthedRequest, res, next) => {
    try {
      const limit = parseLimit(req.query.limit, 50, 200);
      const search = typeof req.query.search === "string" ? req.query.search : undefined;
      const contacts = await deps.inbox.listContacts(req.user!.workspaceId, {
        search,
        limit,
      });
      res.json({ contacts });
    } catch (error) {
      next(error);
    }
  });

  app.post("/v1/contacts", requireAuth, async (req: AuthedRequest, res, next) => {
    try {
      const parsed = contactSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: "invalid_request", issues: parsed.error.issues });
        return;
      }

      const workspace = await deps.inbox.getWorkspace(req.user!.workspaceId);
      if (!workspace) {
        res.status(404).json({ error: "workspace_not_found" });
        return;
      }

      const used = await deps.inbox.countContacts(req.user!.workspaceId);
      const quota = checkQuota(workspace.plan, "contacts", used);
      if (!quota.allowed) {
        res.status(402).json({ error: "plan_limit_reached", quota });
        return;
      }

      const contact = await deps.inbox.createContact({
        workspaceId: req.user!.workspaceId,
        ...parsed.data,
      });
      res.status(201).json({ contact });
    } catch (error) {
      next(error);
    }
  });

  // --- WhatsApp webhook -----------------------------------------------------

  app.get("/webhooks/whatsapp", (req, res) => {
    const ok = verifySubscriptionChallenge({
      mode: typeof req.query["hub.mode"] === "string" ? req.query["hub.mode"] : undefined,
      token: typeof req.query["hub.verify_token"] === "string" ? req.query["hub.verify_token"] : undefined,
      expectedToken: deps.config.whatsapp.verifyToken,
    });

    if (!ok) {
      res.status(403).send("forbidden");
      return;
    }

    res.status(200).send(String(req.query["hub.challenge"] ?? ""));
  });

  app.post("/webhooks/whatsapp", async (req, res, next) => {
    try {
      const rawBody = (req as Request & { rawBody?: Buffer }).rawBody ?? Buffer.from("");

      if (deps.config.whatsapp.appSecret) {
        const valid = verifyWebhookSignature({
          appSecret: deps.config.whatsapp.appSecret,
          rawBody,
          header: req.header("x-hub-signature-256"),
        });
        if (!valid) {
          res.status(401).json({ error: "invalid_signature" });
          return;
        }
      }

      const summary = await ingestWebhook(deps.webhook, req.body);
      res.status(200).json(summary);
    } catch (error) {
      next(error);
    }
  });

  // --- error handling -------------------------------------------------------

  app.use((_req, res) => {
    res.status(404).json({ error: "not_found" });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof PolicyRejection) {
      res.status(422).json({
        error: "send_blocked_by_policy",
        code: error.decision.code,
        reason: error.decision.reason,
      });
      return;
    }

    if (error instanceof SendFailure) {
      res.status(502).json({ error: error.code, message: error.message });
      return;
    }

    if (error instanceof ConversationNotFound) {
      res.status(404).json({ error: "conversation_not_found" });
      return;
    }

    const message = error instanceof Error ? error.message : "unexpected_error";
    res.status(500).json({ error: "internal_error", message });
  });

  return app;
}

export type { SendContext };
