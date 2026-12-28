/**
 * Workflow engine (pure core).
 *
 * The editor draws a graph; this module executes it. Execution is expressed as
 * a step function so it can run inside a queue worker, be resumed after a
 * delay, and be replayed deterministically in tests. No node types are added
 * without a matching guard here, which is what prevents the "javascript code
 * node" style remote code execution found in the legacy flow builder.
 */

export type NodeKind =
  | "trigger"
  | "condition"
  | "action"
  | "delay"
  | "wait_for_reply"
  | "split"
  | "human_approval"
  | "stop";

export type WorkflowNode = {
  id: string;
  kind: NodeKind;
  label: string;
  config: Record<string, unknown>;
  /** Outgoing edges; condition nodes use ports "true"/"false". */
  next?: string[];
  branch?: { true?: string; false?: string };
};

export type WorkflowGraph = {
  nodes: WorkflowNode[];
  entry: string;
};

export type ExecutionContext = {
  workspaceId: string;
  contactId?: string;
  conversationId?: string;
  variables: Record<string, unknown>;
  /** Number of node executions, hard-stopped to prevent infinite loops. */
  steps: number;
};

export type StepOutcome =
  | { type: "advance"; nextNodeId: string | null; context: ExecutionContext; note?: string }
  | { type: "wait"; until: Date; nextNodeId: string; context: ExecutionContext }
  | { type: "await_human"; nextNodeId: string; context: ExecutionContext }
  | { type: "stop"; context: ExecutionContext; reason: string }
  | { type: "error"; message: string };

export const MAX_STEPS = 200;

/** Capability whitelist: an action node can only do what is listed here. */
export const ALLOWED_ACTIONS = [
  "send_template",
  "send_message",
  "assign_conversation",
  "update_contact",
  "update_deal_stage",
  "add_tag",
  "create_task",
  "notify_team",
  "call_ai_agent",
  "http_request_allowlisted",
  "close_conversation",
  "escalate_to_human",
] as const;

export type AllowedAction = (typeof ALLOWED_ACTIONS)[number];

export function isAllowedAction(value: unknown): value is AllowedAction {
  return typeof value === "string" && (ALLOWED_ACTIONS as readonly string[]).includes(value);
}

export function validateGraph(graph: WorkflowGraph): string[] {
  const issues: string[] = [];
  const ids = new Set(graph.nodes.map((n) => n.id));

  if (graph.nodes.length === 0) issues.push("Graph has no nodes.");
  if (!ids.has(graph.entry)) issues.push(`Entry node "${graph.entry}" does not exist.`);
  if (new Set(graph.nodes.map((n) => n.id)).size !== graph.nodes.length) {
    issues.push("Duplicate node ids detected.");
  }

  for (const node of graph.nodes) {
    for (const target of [...(node.next ?? []), ...(node.branch?.true ? [node.branch.true] : []), ...(node.branch?.false ? [node.branch.false] : [])]) {
      if (!ids.has(target)) issues.push(`Node "${node.id}" points to missing node "${target}".`);
    }
    if (node.kind === "condition" && (!node.branch?.true || !node.branch?.false)) {
      issues.push(`Condition node "${node.id}" must define both true and false branches.`);
    }
    if (node.kind === "action" && !isAllowedAction(node.config.action)) {
      issues.push(`Node "${node.id}" uses an action outside the allowlist.`);
    }
    if (node.kind === "delay") {
      const seconds = Number(node.config.seconds ?? 0);
      if (!Number.isFinite(seconds) || seconds < 0 || seconds > 60 * 60 * 24 * 30) {
        issues.push(`Node "${node.id}" has an invalid delay (0s - 30d allowed).`);
      }
    }
  }

  return issues;
}

export type ConditionEvaluator = (node: WorkflowNode, ctx: ExecutionContext) => boolean;

export function createDefaultConditionEvaluator(): ConditionEvaluator {
  return (node, ctx) => {
    const variable = String(node.config.variable ?? "");
    const operator = String(node.config.operator ?? "equals");
    const expected = node.config.value;
    const actual = ctx.variables[variable];

    switch (operator) {
      case "exists":
        return actual !== undefined && actual !== null && actual !== "";
      case "not_equals":
        return actual !== expected;
      case "contains":
        return typeof actual === "string" && typeof expected === "string"
          ? actual.toLowerCase().includes(expected.toLowerCase())
          : false;
      case "greater_than":
        return Number(actual) > Number(expected);
      case "less_than":
        return Number(actual) < Number(expected);
      case "equals":
      default:
        return actual === expected;
    }
  };
}

/**
 * Execute one node and return the transition. Callers loop and persist the
 * returned context after every step, which makes runs resumable.
 */
export function step(
  graph: WorkflowGraph,
  currentNodeId: string,
  context: ExecutionContext,
  now: Date,
  evaluateCondition: ConditionEvaluator = createDefaultConditionEvaluator(),
): StepOutcome {
  const node = graph.nodes.find((n) => n.id === currentNodeId);
  if (!node) return { type: "error", message: `Unknown node ${currentNodeId}` };

  if (context.steps >= MAX_STEPS) {
    return { type: "stop", context, reason: "Step budget exhausted (possible loop)." };
  }

  const nextContext: ExecutionContext = { ...context, steps: context.steps + 1 };

  switch (node.kind) {
    case "trigger":
      return {
        type: "advance",
        nextNodeId: node.next?.[0] ?? null,
        context: nextContext,
      };

    case "condition": {
      const branchId = evaluateCondition(node, nextContext) ? node.branch?.true : node.branch?.false;
      return {
        type: "advance",
        nextNodeId: branchId ?? null,
        context: nextContext,
        note: `condition:${branchId ?? "none"}`,
      };
    }

    case "action": {
      if (!isAllowedAction(node.config.action)) {
        return { type: "error", message: `Blocked action: ${String(node.config.action)}` };
      }
      return {
        type: "advance",
        nextNodeId: node.next?.[0] ?? null,
        context: nextContext,
        note: `action:${node.config.action}`,
      };
    }

    case "delay": {
      const seconds = Number(node.config.seconds ?? 0);
      const until = new Date(now.getTime() + seconds * 1000);
      const following = node.next?.[0];
      if (!following) return { type: "stop", context: nextContext, reason: "Delay node has no continuation." };
      return { type: "wait", until, nextNodeId: following, context: nextContext };
    }

    case "wait_for_reply": {
      const following = node.next?.[0];
      if (!following) return { type: "stop", context: nextContext, reason: "No continuation after reply wait." };
      return { type: "wait", until: new Date(now.getTime() + 24 * 3600 * 1000), nextNodeId: following, context: nextContext };
    }

    case "split": {
      // Deterministic weighting: choose deterministically by contact id hash so
      // tests are reproducible and A/B assignment is stable per contact.
      const seed = String(nextContext.contactId ?? "anon");
      let hash = 0;
      for (let i = 0; i < seed.length; i++) hash = (hash * 33 + seed.charCodeAt(i)) % 100;
      const index = hash % Math.max(1, node.next?.length ?? 1);
      return {
        type: "advance",
        nextNodeId: node.next?.[index] ?? null,
        context: nextContext,
        note: `split:${index}`,
      };
    }

    case "human_approval":
      return {
        type: "await_human",
        nextNodeId: node.next?.[0] ?? "",
        context: nextContext,
      };

    case "stop":
      return { type: "stop", context: nextContext, reason: String(node.config.reason ?? "stop node") };

    default:
      return { type: "error", message: `Unsupported node kind: ${node.kind}` };
  }
}

export type RunResult = {
  status: "completed" | "waiting" | "stopped" | "failed";
  steps: Array<{ nodeId: string; kind: NodeKind; note?: string }>;
  context: ExecutionContext;
  waitUntil?: Date;
  error?: string;
};

/** Convenience runner used by tests and the dry-run simulator in the UI. */
export function runGraph(
  graph: WorkflowGraph,
  context: ExecutionContext,
  options: { now?: Date; maxSteps?: number } = {},
): RunResult {
  const now = options.now ?? new Date();
  const limit = options.maxSteps ?? MAX_STEPS;
  const trail: RunResult["steps"] = [];

  let currentId: string | null = graph.entry;
  let ctx = context;

  while (currentId) {
    const node = graph.nodes.find((n) => n.id === currentId);
    if (!node) return { status: "failed", steps: trail, context: ctx, error: `Unknown node ${currentId}` };

    const outcome = step(graph, currentId, ctx, now);
    trail.push({ nodeId: node.id, kind: node.kind, note: "note" in outcome ? outcome.note : undefined });

    if (outcome.type === "error") {
      return { status: "failed", steps: trail, context: ctx, error: outcome.message };
    }
    if (outcome.type === "stop") {
      return { status: "stopped", steps: trail, context: outcome.context };
    }
    if (outcome.type === "wait") {
      return { status: "waiting", steps: trail, context: outcome.context, waitUntil: outcome.until };
    }
    if (outcome.type === "await_human") {
      return { status: "waiting", steps: trail, context: outcome.context };
    }

    ctx = outcome.context;
    currentId = outcome.nextNodeId;
    if (trail.length >= limit) {
      return { status: "stopped", steps: trail, context: ctx };
    }
  }

  return { status: "completed", steps: trail, context: ctx };
}
