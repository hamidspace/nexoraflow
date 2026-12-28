/**
 * Auth persistence for Postgres.
 */

import type { PrismaClient } from "@nexoraflow/database";
import type { AuthRepository } from "./contracts";

export class PrismaAuthRepository implements AuthRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findUserForLogin(email: string) {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        memberships: {
          where: { status: "ACTIVE" },
          select: { workspaceId: true, role: true },
        },
      },
    });

    if (!user) return null;

    return {
      id: user.id,
      email: user.email,
      name: user.name ?? "",
      passwordHash: user.passwordHash,
      memberships: user.memberships.map((m) => ({
        workspaceId: m.workspaceId,
        role: m.role,
      })),
    };
  }

  async createSession(input: {
    userId: string;
    tokenHash: string;
    expiresAt: Date;
    ip: string | null;
    userAgent: string | null;
  }): Promise<void> {
    await this.prisma.session.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
        ip: input.ip,
        userAgent: input.userAgent,
      },
    });
  }

  async isSessionActive(tokenHash: string, now: Date): Promise<boolean> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      select: { expiresAt: true, revokedAt: true },
    });
    if (!session) return false;
    if (session.revokedAt !== null) return false;
    return session.expiresAt.getTime() > now.getTime();
  }

  async revokeSession(tokenHash: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async touchLastLogin(userId: string, at: Date): Promise<void> {
    await this.prisma.user.update({ where: { id: userId }, data: { lastLoginAt: at } });
  }
}
