/**
 * @nexoraflow/shared - framework agnostic domain core.
 *
 * Everything here is pure TypeScript with no Next.js, Express or Prisma import,
 * so the same rules run in the web app, the API service, background workers and
 * unit tests. Duplicating these rules per surface is exactly what the legacy
 * audit got wrong.
 */

export * from "./auth/rbac";
export * from "./auth/token";
export * from "./tenant/guard";
export * from "./whatsapp/policy";
export * from "./whatsapp/client";
export * from "./ai/provider";
export * from "./ai/agent";
export * from "./workflow/engine";
