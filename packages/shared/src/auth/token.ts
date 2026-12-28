import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Stateless, signed session tokens.
 *
 * Format: base64url(payload).base64url(hmac) where payload is JSON.
 * The HMAC key is AUTH_SECRET. This module deliberately has zero framework
 * imports so it can be unit tested in isolation and reused by API routes,
 * server actions and background workers.
 */

export type SessionPayload = {
  /** user id */
  sub: string;
  /** active workspace id */
  wid: string;
  /** workspace role */
  role: string;
  /** issued at (epoch seconds) */
  iat: number;
  /** expires at (epoch seconds) */
  exp: number;
  /** token id, allows later server-side revocation */
  jti: string;
};

const ALG = "sha256";

function resolveSecret(secret?: string): string {
  const value = secret ?? process.env.AUTH_SECRET ?? "";
  if (value.length < 16) {
    throw new Error(
      "AUTH_SECRET is missing or too short. Set a 48-byte random value in .env",
    );
  }
  return value;
}

function b64url(input: Buffer): string {
  return input
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function fromB64url(input: string): Buffer {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64");
}

function sign(data: string, secret: string): string {
  return b64url(createHmac(ALG, secret).update(data).digest());
}

export function createSessionToken(
  input: Pick<SessionPayload, "sub" | "wid" | "role"> & { ttlSeconds?: number },
  options: { secret?: string; now?: number } = {},
): string {
  const secret = resolveSecret(options.secret);
  const now = options.now ?? Math.floor(Date.now() / 1000);
  const ttl = input.ttlSeconds ?? 60 * 60 * 24 * 7;

  const payload: SessionPayload = {
    sub: input.sub,
    wid: input.wid,
    role: input.role,
    iat: now,
    exp: now + ttl,
    jti: randomBytes(12).toString("hex"),
  };

  const encoded = b64url(Buffer.from(JSON.stringify(payload), "utf8"));
  return `${encoded}.${sign(encoded, secret)}`;
}

export type VerifyResult =
  | { ok: true; payload: SessionPayload }
  | { ok: false; reason: "malformed" | "bad_signature" | "expired" };

export function verifySessionToken(
  token: string | undefined | null,
  options: { secret?: string; now?: number } = {},
): VerifyResult {
  if (!token || !token.includes(".")) return { ok: false, reason: "malformed" };

  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return { ok: false, reason: "malformed" };

  let secret: string;
  try {
    secret = resolveSecret(options.secret);
  } catch {
    return { ok: false, reason: "malformed" };
  }

  const expected = sign(encoded, secret);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, reason: "bad_signature" };
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(fromB64url(encoded).toString("utf8")) as SessionPayload;
  } catch {
    return { ok: false, reason: "malformed" };
  }

  const now = options.now ?? Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== "number" || payload.exp <= now) {
    return { ok: false, reason: "expired" };
  }
  if (!payload.sub || !payload.wid) return { ok: false, reason: "malformed" };

  return { ok: true, payload };
}

export const SESSION_COOKIE =
  process.env.SESSION_COOKIE_NAME || "nxf_session";

export const SESSION_MAX_AGE_SECONDS = Number(
  process.env.SESSION_TTL_HOURS || 168,
) * 3600;
