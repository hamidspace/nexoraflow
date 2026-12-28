/**
 * Email + password login and stateless session verification.
 *
 * The signed token carries the active workspace, so every downstream query can
 * be scoped before it touches the database. The server keeps a session row so
 * tokens can be revoked without rotating the signing secret.
 */

import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { createSessionToken, verifySessionToken } from "@nexoraflow/shared";
import type { AuthRepository, AuthenticatedUser } from "../repositories/contracts";

export type AuthDeps = {
  repo: AuthRepository;
  secret: string;
  sessionTtlSeconds?: number;
  now?: () => Date;
};

export class InvalidCredentials extends Error {
  constructor() {
    super("Invalid email or password.");
    this.name = "InvalidCredentials";
  }
}

export type LoginResult = {
  token: string;
  expiresAt: Date;
  user: AuthenticatedUser;
};

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function login(
  deps: AuthDeps,
  input: {
    email: string;
    password: string;
    workspaceId?: string;
    ip?: string | null;
    userAgent?: string | null;
  },
): Promise<LoginResult> {
  const record = await deps.repo.findUserForLogin(input.email.trim().toLowerCase());
  if (!record) throw new InvalidCredentials();

  const passwordOk = await bcrypt.compare(input.password, record.passwordHash);
  if (!passwordOk) throw new InvalidCredentials();

  const membership = input.workspaceId
    ? record.memberships.find((m) => m.workspaceId === input.workspaceId)
    : record.memberships[0];

  if (!membership) throw new InvalidCredentials();

  const ttl = deps.sessionTtlSeconds ?? 60 * 60 * 24 * 7;
  const nowSeconds = Math.floor((deps.now ? deps.now() : new Date()).getTime() / 1000);

  const token = createSessionToken(
    {
      sub: record.id,
      wid: membership.workspaceId,
      role: membership.role,
      ttlSeconds: ttl,
    },
    { secret: deps.secret, now: nowSeconds },
  );

  const expiresAt = new Date((nowSeconds + ttl) * 1000);

  await deps.repo.createSession({
    userId: record.id,
    tokenHash: hashToken(token),
    expiresAt,
    ip: input.ip ?? null,
    userAgent: input.userAgent ?? null,
  });

  await deps.repo.touchLastLogin(record.id, new Date(nowSeconds * 1000));

  return {
    token,
    expiresAt,
    user: {
      userId: record.id,
      workspaceId: membership.workspaceId,
      role: membership.role,
      email: record.email,
      name: record.name,
    },
  };
}

export async function authenticate(
  deps: AuthDeps,
  token: string | null | undefined,
): Promise<AuthenticatedUser | null> {
  if (!token) return null;

  const verdict = verifySessionToken(token, { secret: deps.secret });
  if (!verdict.ok) return null;

  const active = await deps.repo.isSessionActive(
    hashToken(token),
    deps.now ? deps.now() : new Date(),
  );
  if (!active) return null;

  return {
    userId: verdict.payload.sub,
    workspaceId: verdict.payload.wid,
    role: verdict.payload.role,
    email: "",
    name: "",
  };
}
