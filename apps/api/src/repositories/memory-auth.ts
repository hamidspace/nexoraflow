/**
 * Auth persistence for demo mode (no database).
 *
 * Used when DATABASE_URL is absent so the API can boot and be exercised end to
 * end with the in-memory repository.
 */

import bcrypt from "bcryptjs";
import type { AuthRepository } from "./contracts";

type StoredSession = { userId: string; expiresAt: Date; revokedAt: Date | null };

export class MemoryAuthRepository implements AuthRepository {
  private readonly users = new Map<
    string,
    {
      id: string;
      email: string;
      name: string;
      passwordHash: string;
      memberships: Array<{ workspaceId: string; role: string }>;
    }
  >();
  private readonly sessions = new Map<string, StoredSession>();

  private constructor() {}

  static async create(input?: {
    workspaceId?: string;
    email?: string;
    password?: string;
    role?: string;
  }): Promise<MemoryAuthRepository> {
    const repo = new MemoryAuthRepository();
    const workspaceId = input?.workspaceId ?? "ws_demo";
    const email = (input?.email ?? "owner@konnektly.test").toLowerCase();
    const password = input?.password ?? "demo-password";

    repo.users.set(email, {
      id: "user_demo",
      email,
      name: "Demo Owner",
      passwordHash: await bcrypt.hash(password, 10),
      memberships: [{ workspaceId, role: input?.role ?? "OWNER" }],
    });

    return repo;
  }

  async findUserForLogin(email: string) {
    return this.users.get(email.toLowerCase()) ?? null;
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ip: string | null;
    userAgent: string | null;
  }): Promise<void> {
    this.sessions.set(input.tokenHash, {
      userId: input.userId,
      expiresAt: input.expiresAt,
      revokedAt: null,
    });
  }

  async isSessionActive(tokenHash: string, now: Date): Promise<boolean> {
    const session = this.sessions.get(tokenHash);
    if (!session) return false;
    if (session.revokedAt !== null) return false;
    return session.expiresAt.getTime() > now.getTime();
  }

  async revokeSession(tokenHash: string): Promise<void> {
    const session = this.sessions.get(tokenHash);
    if (session) session.revokedAt = new Date();
  }

  async touchLastLogin(): Promise<void> {
    // No-op: demo users carry no login timestamp.
  }
}
