/**
 * API entry point.
 *
 * Two runtime shapes:
 *  - DATABASE_URL set  -> Prisma repositories (real Postgres);
 *  - DATABASE_URL unset -> in-memory repositories (demo / local UI wiring).
 *
 * The WhatsApp transport is selected independently: demo mode keeps every send
 * in a local outbox so nothing leaves the machine.
 */

import { createTransport } from "@nexoraflow/shared";
import { loadConfig } from "./config";
import { createApp } from "./http/app";
import type { AuthRepository, InboxRepository, WebhookRepository } from "./repositories/contracts";
import { MemoryAuthRepository } from "./repositories/memory-auth";
import { MemoryRepository } from "./repositories/memory";

async function main(): Promise<void> {
  const config = loadConfig(process.env);

  const hasDatabase = Boolean(config.databaseUrl);

  let inbox: InboxRepository;
  let webhook: WebhookRepository;
  let authRepo: AuthRepository;

  if (hasDatabase) {
    const { getPrismaClient } = await import("@nexoraflow/database");
    const { PrismaInboxRepository } = await import("./repositories/prisma");
    const { PrismaAuthRepository } = await import("./repositories/prisma-auth");

    const prisma = getPrismaClient();
    const prismaInbox = new PrismaInboxRepository(prisma);

    inbox = prismaInbox;
    webhook = prismaInbox;
    authRepo = new PrismaAuthRepository(prisma);
  } else {
    const memory = new MemoryRepository();
    memory.registerAccount("demo-phone-number-id");

    inbox = memory;
    webhook = memory;
    authRepo = await MemoryAuthRepository.create();
  }

  // createTransport() reads WHATSAPP_DEMO_MODE / WHATSAPP_APP_SECRET itself and
  // falls back to the demo outbox whenever no app secret is configured.
  const transport = createTransport();

  const app = createApp({ config, inbox, webhook, authRepo, transport });

  const server = app.listen(config.port, () => {
    const mode = hasDatabase ? "postgres" : "in-memory";
    const wa = transport.isDemo ? "demo transport" : "cloud api transport";
    console.log(
      `konnektly api listening on http://localhost:${config.port} (${mode}, ${wa})`,
    );
  });

  const shutdown = (signal: string) => {
    console.log(`received ${signal}, shutting down`);
    server.close(() => process.exit(0));
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main().catch((error) => {
  console.error("fatal: failed to start api", error);
  process.exit(1);
});
