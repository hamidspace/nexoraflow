/**
 * Meta signs webhook deliveries with HMAC-SHA256 over the raw request body.
 * The comparison is constant time and the body must be the exact bytes received
 * before any JSON parsing, otherwise the signature never matches.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

export function computeSignature(appSecret: string, rawBody: Buffer): string {
  return "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");
}

export function verifyWebhookSignature(input: {
  appSecret: string;
  rawBody: Buffer;
  header: string | undefined | null;
}): boolean {
  const { appSecret, rawBody, header } = input;
  if (!appSecret) return false;
  if (!header || !header.startsWith("sha256=")) return false;

  const expected = Buffer.from(computeSignature(appSecret, rawBody), "utf8");
  const provided = Buffer.from(header, "utf8");
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}

export function verifySubscriptionChallenge(input: {
  mode: string | undefined;
  token: string | undefined;
  expectedToken: string;
}): boolean {
  if (!input.expectedToken) return false;
  return input.mode === "subscribe" && input.token === input.expectedToken;
}
