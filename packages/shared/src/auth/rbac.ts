/**
 * Role based access control.
 *
 * A single permission catalogue is the source of truth for UI affordances,
 * server action guards and API scopes. Roles are workspace-scoped; there is no
 * global "admin" shortcut inside a tenant, which is exactly the failure mode
 * found in the legacy audit (Spatie installed, permissions never enforced).
 */

export type Role =
  | "OWNER"
  | "ADMIN"
  | "SALES_MANAGER"
  | "SALES_AGENT"
  | "SUPPORT_AGENT"
  | "MARKETING_MANAGER"
  | "ANALYST";

export type Permission =
  // workspace administration
  | "workspace:read"
  | "workspace:update"
  | "workspace:delete"
  | "members:read"
  | "members:invite"
  | "members:update"
  | "members:remove"
  | "billing:read"
  | "billing:manage"
  | "audit:read"
  // inbox
  | "inbox:read"
  | "inbox:reply"
  | "inbox:assign"
  | "inbox:close"
  | "inbox:internal_note"
  // crm
  | "contacts:read"
  | "contacts:write"
  | "contacts:delete"
  | "contacts:export"
  | "deals:read"
  | "deals:write"
  | "deals:delete"
  // ai
  | "agents:read"
  | "agents:write"
  | "knowledge:read"
  | "knowledge:write"
  // automation and campaigns
  | "workflows:read"
  | "workflows:write"
  | "campaigns:read"
  | "campaigns:write"
  | "campaigns:send"
  | "templates:read"
  | "templates:write"
  // analytics and platform
  | "analytics:read"
  | "integrations:read"
  | "integrations:write"
  | "apikeys:manage";

const ALL: Permission[] = [
  "workspace:read",
  "workspace:update",
  "workspace:delete",
  "members:read",
  "members:invite",
  "members:update",
  "members:remove",
  "billing:read",
  "billing:manage",
  "audit:read",
  "inbox:read",
  "inbox:reply",
  "inbox:assign",
  "inbox:close",
  "inbox:internal_note",
  "contacts:read",
  "contacts:write",
  "contacts:delete",
  "contacts:export",
  "deals:read",
  "deals:write",
  "deals:delete",
  "agents:read",
  "agents:write",
  "knowledge:read",
  "knowledge:write",
  "workflows:read",
  "workflows:write",
  "campaigns:read",
  "campaigns:write",
  "campaigns:send",
  "templates:read",
  "templates:write",
  "analytics:read",
  "integrations:read",
  "integrations:write",
  "apikeys:manage",
];

const READ_ONLY: Permission[] = [
  "workspace:read",
  "members:read",
  "inbox:read",
  "contacts:read",
  "deals:read",
  "agents:read",
  "knowledge:read",
  "workflows:read",
  "campaigns:read",
  "templates:read",
  "analytics:read",
  "integrations:read",
  "billing:read",
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: ALL,
  ADMIN: ALL.filter((p) => p !== "workspace:delete"),
  SALES_MANAGER: [
    "workspace:read",
    "members:read",
    "inbox:read",
    "inbox:reply",
    "inbox:assign",
    "inbox:close",
    "inbox:internal_note",
    "contacts:read",
    "contacts:write",
    "contacts:export",
    "deals:read",
    "deals:write",
    "deals:delete",
    "agents:read",
    "knowledge:read",
    "workflows:read",
    "campaigns:read",
    "templates:read",
    "analytics:read",
    "integrations:read",
  ],
  SALES_AGENT: [
    "workspace:read",
    "inbox:read",
    "inbox:reply",
    "inbox:internal_note",
    "contacts:read",
    "contacts:write",
    "deals:read",
    "deals:write",
    "agents:read",
    "knowledge:read",
    "templates:read",
    "analytics:read",
  ],
  SUPPORT_AGENT: [
    "workspace:read",
    "inbox:read",
    "inbox:reply",
    "inbox:assign",
    "inbox:close",
    "inbox:internal_note",
    "contacts:read",
    "deals:read",
    "agents:read",
    "knowledge:read",
    "templates:read",
  ],
  MARKETING_MANAGER: [
    "workspace:read",
    "inbox:read",
    "contacts:read",
    "contacts:write",
    "contacts:export",
    "campaigns:read",
    "campaigns:write",
    "campaigns:send",
    "templates:read",
    "templates:write",
    "workflows:read",
    "workflows:write",
    "agents:read",
    "knowledge:read",
    "analytics:read",
    "integrations:read",
  ],
  ANALYST: READ_ONLY,
};

export function permissionsFor(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? READ_ONLY;
}

export function can(role: Role, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}

export function canAny(role: Role, permissions: Permission[]): boolean {
  return permissions.some((p) => can(role, p));
}

export class AuthorizationError extends Error {
  constructor(
    message: string,
    readonly required: Permission,
    readonly role: Role,
  ) {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** Throws instead of returning false: silent denial is how data leaks happen. */
export function requirePermission(role: Role, permission: Permission): void {
  if (!can(role, permission)) {
    throw new AuthorizationError(
      `Role ${role} is not permitted to ${permission}`,
      permission,
      role,
    );
  }
}

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: "Owner",
  ADMIN: "Administrator",
  SALES_MANAGER: "Sales Manager",
  SALES_AGENT: "Sales Agent",
  SUPPORT_AGENT: "Support Agent",
  MARKETING_MANAGER: "Marketing Manager",
  ANALYST: "Analyst",
};
