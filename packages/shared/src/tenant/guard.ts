/**
 * Tenant isolation helpers.
 *
 * Every server-side read or write goes through one of these to guarantee that a
 * resource belonging to workspace A can never be reached from a session bound
 * to workspace B. This is the concrete fix for the split-tenancy confusion
 * (user_id vs workspace_id) documented in the legacy audit.
 */

import { AuthorizationError, type Permission, requirePermission, type Role } from "../auth/rbac";

export type TenantSession = {
  userId: string;
  workspaceId: string;
  role: Role;
};

export class TenantIsolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantIsolationError";
  }
}

/** Throws unless the session is authenticated and still bound to this workspace. */
export function assertWorkspaceScope(
  session: TenantSession | null,
  resourceWorkspaceId: string | null | undefined,
): void {
  if (!session) throw new AuthorizationError("Not authenticated", "workspace:read", "ANALYST");
  if (!resourceWorkspaceId) {
    throw new TenantIsolationError("Resource is not workspace scoped.");
  }
  if (session.workspaceId !== resourceWorkspaceId) {
    // Deliberately vague: do not leak existence of another tenant's record.
    throw new TenantIsolationError("Resource not found in the active workspace.");
  }
}

/** Build a Prisma filter fragment, forcing the workspace predicate. */
export function scopedWhere<T extends Record<string, unknown>>(
  session: TenantSession,
  filter: T = {} as T,
): T & { workspaceId: string } {
  const leaked = (filter as Record<string, unknown>).workspaceId;
  if (leaked && leaked !== session.workspaceId) {
    throw new TenantIsolationError("Filter workspace does not match session workspace.");
  }
  return { ...filter, workspaceId: session.workspaceId };
}

/** Combined guard used by server actions: tenant scope + permission + input. */
export function guardAction(
  session: TenantSession | null,
  workspaceId: string,
  permission: Permission,
): TenantSession {
  if (!session) throw new AuthorizationError("Not authenticated", permission, "ANALYST");
  assertWorkspaceScope(session, workspaceId);
  requirePermission(session.role, permission);
  return session;
}

/** Plans are enforced centrally so a workspace cannot exceed its tier limits. */
export type PlanLimits = {
  seats: number;
  numbers: number;
  contacts: number;
  aiAgents: number;
  monthlyMessages: number;
  workflows: number;
  whiteLabel: boolean;
  apiAccess: boolean;
};

export const PLAN_LIMITS: Record<string, PlanLimits> = {
  STARTER: {
    seats: 2,
    numbers: 1,
    contacts: 2_000,
    aiAgents: 1,
    monthlyMessages: 5_000,
    workflows: 3,
    whiteLabel: false,
    apiAccess: false,
  },
  GROWTH: {
    seats: 6,
    numbers: 2,
    contacts: 10_000,
    aiAgents: 5,
    monthlyMessages: 30_000,
    workflows: 20,
    whiteLabel: false,
    apiAccess: true,
  },
  BUSINESS: {
    seats: 20,
    numbers: 5,
    contacts: 100_000,
    aiAgents: 20,
    monthlyMessages: 150_000,
    workflows: 100,
    whiteLabel: true,
    apiAccess: true,
  },
  AGENCY: {
    seats: 50,
    numbers: 25,
    contacts: 500_000,
    aiAgents: 50,
    monthlyMessages: 500_000,
    workflows: 300,
    whiteLabel: true,
    apiAccess: true,
  },
  ENTERPRISE: {
    seats: 999,
    numbers: 999,
    contacts: 999_999_999,
    aiAgents: 999,
    monthlyMessages: 9_999_999,
    workflows: 9_999,
    whiteLabel: true,
    apiAccess: true,
  },
};

export type QuotaCheck = { allowed: boolean; limit: number; used: number; remaining: number };

export function checkQuota(plan: string, metric: keyof PlanLimits, used: number): QuotaCheck {
  const limits = PLAN_LIMITS[plan] ?? PLAN_LIMITS.STARTER;
  const raw = limits[metric];
  const limit = typeof raw === "number" ? raw : raw ? 1 : 0;
  const remaining = Math.max(0, limit - used);
  return { allowed: used < limit, limit, used, remaining };
}
