import Link from "next/link";
import { Bot, BrainCircuit, Check, Gauge, MessageSquare, ShieldCheck, Sparkles, Wrench } from "lucide-react";
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader, Progress, StatCard, statusTone } from "@/components/ui";
import { demoAgents } from "@/lib/demo/data";

export const metadata = { title: "AI Agents" };

const SAFETY_RULES = [
  "Prompt-injection patterns are stripped before the model sees the message.",
  "Tools are allowlisted — no code execution, no payment or refund actions.",
  "Low confidence or explicit request hands the thread to a human immediately.",
  "PII is masked in logs and in the model prompt where not required.",
];

export default function AgentsPage() {
  const totalConversations = demoAgents.reduce((s, a) => s + a.conversations, 0);
  const avgResolution = Math.round(demoAgents.reduce((s, a) => s + a.resolution, 0) / demoAgents.length);
  const active = demoAgents.filter((a) => a.status === "Active").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Automation"
        title="AI agents"
        description="Purpose-built agents for sales, support and qualification — each with its own tools, knowledge and escalation rules."
        actions={
          <>
            <Link href="/workflows">
              <Button variant="secondary">
                <Wrench size={14} /> Workflows
              </Button>
            </Link>
            <Button>
              <Sparkles size={14} /> New agent
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Agents" value={`${active}/${demoAgents.length}`} hint="Active in the demo workspace" />
        <StatCard label="Conversations handled" value={String(totalConversations)} hint="Lifetime, all agents" accent="accent" />
        <StatCard label="Average resolution" value={`${avgResolution}%`} hint="Resolved without human help" accent="success" />
        <StatCard label="Escalation reasons" value="8" hint="Confidence, request, policy, sentiment" accent="warning" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {demoAgents.map((agent) => (
          <Card key={agent.id} className="p-5">
            <div className="flex items-start gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white">
                <Bot size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{agent.name}</p>
                  <Badge tone={statusTone[agent.status] ?? "neutral"}>{agent.status}</Badge>
                  <Badge tone="brand">{agent.type}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {agent.provider} · {agent.model} · threshold {Math.round(agent.confidence * 100)}%
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border-subtle)] p-3">
                <p className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <MessageSquare size={11} /> Conversations
                </p>
                <p className="mt-1 text-lg font-semibold">{agent.conversations}</p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] p-3">
                <p className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                  <Gauge size={11} /> Resolution
                </p>
                <p className="mt-1 text-lg font-semibold">{agent.resolution}%</p>
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                <Wrench size={11} /> Tools
              </p>
              <div className="flex flex-wrap gap-1.5">
                {agent.tools.map((tool) => (
                  <span
                    key={tool}
                    className="rounded-md bg-[var(--surface-muted)] px-2 py-1 font-mono text-[10px] text-[var(--text-secondary)]"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-3">
              <p className="mb-1.5 flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                <BrainCircuit size={11} /> Knowledge
              </p>
              <div className="flex flex-wrap gap-1.5">
                {agent.knowledge.map((item) => (
                  <span key={item} className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[10px]">
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
              <Progress
                label="Confidence threshold"
                value={agent.confidence * 100}
                tone={agent.confidence >= 0.75 ? "success" : "warning"}
              />
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Safety rails" subtitle="Applied to every agent, not configurable per customer" />
          <ul className="space-y-2.5 p-5">
            {SAFETY_RULES.map((rule) => (
              <li key={rule} className="flex items-start gap-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <Check size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                {rule}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-300">
            <ShieldCheck size={17} />
          </span>
          <p className="mt-3 text-sm font-semibold">Human takeover is always one click</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            When an agent escalates, the conversation is assigned and the AI is muted for that thread until a human
            hands it back. The reason is recorded with the transcript.
          </p>
        </Card>
      </div>

      {demoAgents.length === 0 ? <EmptyState title="No agents configured" body="Create a sales or support agent to start automating replies." /> : null}
    </div>
  );
}
