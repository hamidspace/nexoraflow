/**
 * Test-only helper: mirror of the server-side signature computation so tests can
 * build valid Meta headers without reaching into private code.
 */

import { createHmac } from "node:crypto";

export function computeSignatureForTest(appSecret: string, rawBody: Buffer): string {
  return "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex");
}
