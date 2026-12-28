import { ArrowDown, Bell, Clock, GitBranch, Play, ShieldCheck, UserCheck, Zap } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";

export const metadata = { title: "Workflows" };

const FLOW = [
  { id: "1", kind: "trigger", title: "Inbound message received", detail: "Any new WhatsApp message in the Sales inbox", icon: Bell, tone: "brand" },
  { id: "2", kind: "condition", title: "Intent is pricing or demo", detail: "Classifier confidence ≥ 0.6", icon: GitBranch, tone: "accent" },
  { id: "3", kind: "action", title: "Send catalog follow-up template", detail: "Approved utility template · variables resolved", icon: Zap, tone: "info" },
  { id: "4", kind: "wait_for_reply", title: "Wait up to 48 hours", detail: "Stops if the customer replies sooner", icon: Clock, tone: "warning" },
  { id: "5", kind: "human_approval", title: "Require human approval", detail: "High-value threads never auto-send", icon: UserCheck, tone: "danger" },
  { id: "6", kind: "action", title: "Update deal stage to Qualified", detail: "CRM write with audit entry", icon: ShieldCheck, tone: "success" },
];

const TONE_CLASS: Record<string, string> = {
  brand: "bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300",
  accent: "bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-300",
  info: "bg-sky-50 text-sky-600 dark:bg-sky-900/30 dark:text-sky-300",
  warning: "bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300",
  danger: "bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-300",
  success: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300",
};

export default function WorkflowsPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Automation"
        title="Workflows"
        description="Deterministic, allowlisted automations. No code execution nodes — the biggest source of risk in legacy builders is deliberately absent."
        actions={<Button><Play size={14} /> Test run</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active workflows" value="3" hint="Out of 4 configured" />
        <StatCard label="Runs this week" value="1,284" hint="Steps executed" accent="accent" />
        <StatCard label="Approvals pending" value="2" hint="Human-in-the-loop gates" accent="warning" />
        <StatCard label="Failed runs" value="0.4%" hint="Retried with backoff" accent="success" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Demo flow: pricing inquiry"
            subtitle="6 nodes · published version 3"
            action={<Badge tone="success">Published</Badge>}
          />
          <ol className="p-5">
            {FLOW.map((node, index) => {
              const Icon = node.icon;
              return (
                <li key={node.id}>
                  <div className="flex items-start gap-3 rounded-xl border border-[var(--border-subtle)] p-3.5">
                    <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE_CLASS[node.tone]}`}>
                      <Icon size={15} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium">{node.title}</p>
                        <span className="rounded-full bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">
                          {node.kind}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{node.detail}</p>
                    </div>
                  </div>
                  {index < FLOW.length - 1 ? (
                    <div className="flex justify-center py-1.5 text-[var(--text-muted)]">
                      <ArrowDown size={13} />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-sm font-semibold">Execution guarantees</p>
            <ul className="mt-3 space-y-2 text-xs text-[var(--text-secondary)]">
              <li>• Every run is capped at 200 steps; loops cannot run forever.</li>
              <li>• Actions are allowlisted — sending templates, updating CRM fields, booking slots.</li>
              <li>• Failures retry with backoff, then raise an incident instead of silently dropping.</li>
              <li>• Delay nodes are evaluated server-side, never in the browser.</li>
            </ul>
          </Card>

          <Card>
            <CardHeader title="Node library" subtitle="What can be placed on the canvas" />
            <ul className="divide-y divide-[var(--border-subtle)] text-xs">
              {[
                ["trigger", "Inbound message, scheduled time, webhook"],
                ["condition", "Field comparison or classifier output"],
                ["action", "Send template, tag contact, update deal"],
                ["delay", "Wait for a fixed duration"],
                ["wait_for_reply", "Pause until the customer answers"],
                ["split", "A/B branch by percentage"],
                ["human_approval", "Block until a teammate approves"],
                ["stop", "End the run with a reason"],
              ].map(([kind, desc]) => (
                <li key={kind} className="flex items-start gap-2 px-4 py-2.5">
                  <span className="shrink-0 font-mono text-[10px] text-brand-600">{kind}</span>
                  <span className="text-[var(--text-secondary)]">{desc}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
