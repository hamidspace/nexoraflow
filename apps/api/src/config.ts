/**
 * Runtime configuration. Every value is read once at boot so a missing secret
 * fails fast instead of surfacing as a 500 halfway through a request.
 */

export type AppConfig = {
  nodeEnv: "development" | "test" | "production";
  port: number;
  databaseUrl: string | null;
  authSecret: string;
  whatsapp: {
    verifyToken: string;
    appSecret: string;
    graphVersion: string;
    systemToken: string | null;
    demoMode: boolean;
  };
  maxPerContactPerDay: number;
};

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const authSecret = env.AUTH_SECRET ?? "";
  if (authSecret.length < 16 && env.NODE_ENV !== "test") {
    throw new Error(
      "AUTH_SECRET must be set to at least 16 characters (see .env.example).",
    );
  }

  const nodeEnv =
    env.NODE_ENV === "production"
      ? "production"
      : env.NODE_ENV === "test"
        ? "test"
        : "development";

  return {
    nodeEnv,
    port: int(env.API_PORT, 4000),
    databaseUrl: env.DATABASE_URL && env.DATABASE_URL.length > 0 ? env.DATABASE_URL : null,
    authSecret: authSecret.length >= 16 ? authSecret : "test-secret-value-32-chars-long",
    whatsapp: {
      verifyToken: env.WHATSAPP_VERIFY_TOKEN ?? "",
      appSecret: env.WHATSAPP_APP_SECRET ?? "",
      graphVersion: env.WHATSAPP_GRAPH_VERSION ?? "v23.0",
      systemToken: env.WHATSAPP_SYSTEM_TOKEN ?? null,
      // Demo mode keeps outbound traffic local: nothing is sent to Meta.
      demoMode: (env.WHATSAPP_DEMO_MODE ?? "true") !== "false",
    },
    maxPerContactPerDay: int(env.MAX_MESSAGES_PER_CONTACT_PER_DAY, 25),
  };
}
