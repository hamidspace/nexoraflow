/**
 * Single Prisma entry point for the whole monorepo.
 *
 * The client is cached on globalThis in development so hot reloads do not open
 * a new connection pool on every edit.
 */

import { PrismaClient } from "@prisma/client";

export * from "@prisma/client";

const globalForPrisma = globalThis as unknown as { __nexoraflowPrisma?: PrismaClient };

export function getPrismaClient(): PrismaClient {
  if (!globalForPrisma.__nexoraflowPrisma) {
    globalForPrisma.__nexoraflowPrisma = new PrismaClient({
      log: process.env.PRISMA_LOG === "true" ? ["query", "warn", "error"] : ["warn", "error"],
    });
  }
  return globalForPrisma.__nexoraflowPrisma;
}
