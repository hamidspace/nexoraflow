/**
 * WhatsApp messaging policy engine.
 *
 * This is the single chokepoint every outbound message must pass through:
 * campaign sender, automation action, AI agent reply and manual inbox send all
 * call evaluateSend() and honour the verdict. It is intentionally pure (no I/O,
 * no Date.now() defaults) so the rule set is exhaustively unit testable.
 *
 * The legacy audit found policy checks scattered across controllers with no
 * shared enforcement; that is the primary compliance risk this module removes.
 */

export type MessageCategory =
  | "MARKETING"
  | "UTILITY"
  | "AUTHENTICATION"
  | "SERVICE";

export type ConsentState = "OPTED_IN" | "OPTED_OUT" | "UNKNOWN";

export type SendIntent =
  | "TEMPLATE"
  | "FREEFORM"
  | "AI_REPLY"
  | "AUTOMATION";

export type PolicyInput = {
  intent: SendIntent;
  category: MessageCategory;
  /** Consent for this specific category (marketing opt-out must not block service). */
  consent: ConsentState;
  /** True when the contact is on the workspace suppression list. */
  suppressed: boolean;
  /** Template approval state, when intent === "TEMPLATE". */
  template?: {
    id: string;
    status: "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "PAUSED";
    category: MessageCategory;
    variablesResolved: boolean;
  };
  /** Timestamp of the customer's most recent inbound message, if any. */
  lastInboundAt?: Date | null;
  /** Current time; injected for deterministic tests. */
  now: Date;
  /** Optional quiet-hours window in the workspace timezone (24h clock). */
  quietHours?: { startHour: number; endHour: number; timezoneOffsetMinutes: number } | null;
  /** Number of messages already sent to this contact inside the rate window. */
  sentInWindow?: number;
  /** Upper bound per contact per 24h, workspace configurable. */
  maxPerWindow?: number;
  /** True when a human agent has taken over the conversation. */
  humanTakeover?: boolean;
};

export type PolicyCode =
  | "OK"
  | "SUPPRESSED"
  | "MISSING_MARKETING_CONSENT"
  | "TEMPLATE_REQUIRED"
  | "TEMPLATE_NOT_APPROVED"
  | "TEMPLATE_CATEGORY_MISMATCH"
  | "TEMPLATE_VARIABLES_UNRESOLVED"
  | "QUIET_HOURS"
  | "RATE_LIMIT"
  | "HUMAN_TAKEOVER";

export type PolicyDecision = {
  allowed: boolean;
  code: PolicyCode;
  /** Human readable reason, safe to show in UI. */
  reason: string;
  /** Secondary findings that do not block but must be surfaced. */
  warnings: PolicyCode[];
  /** Whether a template is mandatory for this send. */
  requiresTemplate: boolean;
  /** Milliseconds until the service window closes; null when already closed. */
  windowRemainingMs: number | null;
};

export const SERVICE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Default per-contact throughput guard, keeps blast radius small. */
export const DEFAULT_MAX_PER_WINDOW = 25;

export function serviceWindowRemaining(
  lastInboundAt: Date | null | undefined,
  now: Date,
): number | null {
  if (!lastInboundAt) return null;
  const elapsed = now.getTime() - lastInboundAt.getTime();
  if (elapsed < 0) return SERVICE_WINDOW_MS;
  const remaining = SERVICE_WINDOW_MS - elapsed;
  return remaining > 0 ? remaining : null;
}

export function isWithinServiceWindow(
  lastInboundAt: Date | null | undefined,
  now: Date,
): boolean {
  return serviceWindowRemaining(lastInboundAt, now) !== null;
}

function localHour(now: Date, offsetMinutes: number): number {
  const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  const local = (utcMinutes + offsetMinutes + 1440) % 1440;
  return Math.floor(local / 60);
}

function inQuietHours(
  now: Date,
  quiet?: PolicyInput["quietHours"],
): boolean {
  if (!quiet) return false;
  const { startHour, endHour, timezoneOffsetMinutes } = quiet;
  if (startHour === endHour) return false;
  const hour = localHour(now, timezoneOffsetMinutes);
  return startHour < endHour
    ? hour >= startHour && hour < endHour
    : hour >= startHour || hour < endHour;
}

function deny(
  code: PolicyCode,
  reason: string,
  extra: Partial<PolicyDecision> = {},
): PolicyDecision {
  return {
    allowed: false,
    code,
    reason,
    warnings: [],
    requiresTemplate: false,
    windowRemainingMs: null,
    ...extra,
  };
}

/**
 * Evaluate a single outbound send. Order of checks mirrors business priority:
 * hard compliance blocks first, then deliverability, then operator preferences.
 */
export function evaluateSend(input: PolicyInput): PolicyDecision {
  const windowRemaining = serviceWindowRemaining(input.lastInboundAt, input.now);
  const inWindow = windowRemaining !== null;
  const templateRequired = !inWindow && input.intent !== "TEMPLATE";

  if (input.suppressed) {
    return deny("SUPPRESSED", "Contact is on the suppression list.", {
      requiresTemplate: templateRequired,
      windowRemainingMs: windowRemaining,
    });
  }

  if (input.consent === "OPTED_OUT" && input.category === "MARKETING") {
    return deny(
      "MISSING_MARKETING_CONSENT",
      "Contact opted out of marketing messages.",
      { requiresTemplate: templateRequired, windowRemainingMs: windowRemaining },
    );
  }

  if (input.category === "MARKETING" && input.consent !== "OPTED_IN") {
    return deny(
      "MISSING_MARKETING_CONSENT",
      "Marketing requires an explicit opt-in record with source and timestamp.",
      { requiresTemplate: templateRequired, windowRemainingMs: windowRemaining },
    );
  }

  if (templateRequired) {
    return deny(
      "TEMPLATE_REQUIRED",
      "The 24-hour customer service window is closed. An approved template is required.",
      { requiresTemplate: true, windowRemainingMs: null },
    );
  }

  if (input.intent === "TEMPLATE") {
    if (!input.template) {
      return deny("TEMPLATE_REQUIRED", "No template selected for this send.", {
        requiresTemplate: true,
        windowRemainingMs: windowRemaining,
      });
    }
    if (input.template.status !== "APPROVED") {
      return deny(
        "TEMPLATE_NOT_APPROVED",
        `Template is ${input.template.status.toLowerCase()} and cannot be sent.`,
        { requiresTemplate: true, windowRemainingMs: windowRemaining },
      );
    }
    if (input.template.category !== input.category) {
      return deny(
        "TEMPLATE_CATEGORY_MISMATCH",
        "Template category does not match the message category being sent.",
        { requiresTemplate: true, windowRemainingMs: windowRemaining },
      );
    }
    if (!input.template.variablesResolved) {
      return deny(
        "TEMPLATE_VARIABLES_UNRESOLVED",
        "Template has unresolved {{variables}}.",
        { requiresTemplate: true, windowRemainingMs: windowRemaining },
      );
    }
  }

  if (input.humanTakeover && input.intent === "AI_REPLY") {
    return deny(
      "HUMAN_TAKEOVER",
      "A human agent has taken over this conversation.",
      { requiresTemplate: false, windowRemainingMs: windowRemaining },
    );
  }

  const max = input.maxPerWindow ?? DEFAULT_MAX_PER_WINDOW;
  if ((input.sentInWindow ?? 0) >= max) {
    return deny(
      "RATE_LIMIT",
      `Per-contact send limit of ${max} messages per 24h reached.`,
      { requiresTemplate: templateRequired, windowRemainingMs: windowRemaining },
    );
  }

  const warnings: PolicyCode[] = [];
  const isOperational = input.category === "SERVICE" || input.category === "UTILITY";
  if (inQuietHours(input.now, input.quietHours) && !isOperational) {
    warnings.push("QUIET_HOURS");
  }

  return {
    allowed: true,
    code: "OK",
    reason: inWindow
      ? "Send permitted inside the 24-hour service window."
      : "Send permitted using an approved template.",
    warnings,
    requiresTemplate: input.intent === "TEMPLATE",
    windowRemainingMs: windowRemaining,
  };
}

/**
 * Cost estimation. Rates come from the MessageRateCard table, never from
 * hardcoded constants, so a Meta pricing change is a data update.
 */
export type RateLookup = (
  countryCode: string,
  category: MessageCategory,
) => number | null;

export type CostEstimate = {
  totalUsd: number;
  currency: "USD";
  breakdown: { category: MessageCategory; count: number; unitRate: number; subtotal: number }[];
  missingRates: { countryCode: string; category: MessageCategory }[];
};

export function estimateCampaignCost(params: {
  countryCode: string;
  category: MessageCategory;
  recipientCount: number;
  lookupRate: RateLookup;
  /** Free service conversations (user-initiated within 24h) are not charged. */
  billableRatio?: number;
}): CostEstimate {
  const { countryCode, category, recipientCount, lookupRate } = params;
  const ratio = params.billableRatio ?? 1;
  const unitRate = lookupRate(countryCode, category);

  if (unitRate === null) {
    return {
      totalUsd: 0,
      currency: "USD",
      breakdown: [],
      missingRates: [{ countryCode, category }],
    };
  }

  const billable = Math.max(0, Math.ceil(recipientCount * ratio));
  const subtotal = Number((unitRate * billable).toFixed(4));

  return {
    totalUsd: subtotal,
    currency: "USD",
    breakdown: [{ category, count: billable, unitRate, subtotal }],
    missingRates: [],
  };
}
