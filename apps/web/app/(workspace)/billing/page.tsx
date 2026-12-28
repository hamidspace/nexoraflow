import { Badge, Card, CardHeader, PageHeader, Progress, StatCard } from "@/components/ui";
import { DataSourceBadge } from "@/components/data-source";
import { loadWorkspace } from "@/lib/api/server";
import { demoWorkspace } from "@/lib/demo/data";
import { formatCurrency } from "@/lib/utils/format";

export const metadata = { title: "Billing" };

// Plan and usage come from the workspace API when a session exists.
export const dynamic = "force-dynamic";

const PLANS = [
  { name: "Starter", price: 49, seats: 2, messages: "1,000 included", features: ["1 WhatsApp number", "Shared inbox", "Basic workflows"] },
  { name: "Growth", price: 149, seats: 6, messages: "10,000 included", features: ["3 numbers", "AI agents", "Consent ledger", "Campaigns"] },
  { name: "Business", price: 399, seats: 20, messages: "50,000 included", features: ["10 numbers", "Advanced attribution", "Approval workflows", "API access"] },
  { name: "Agency", price: 899, seats: 50, messages: "250,000 included", features: ["Unlimited numbers", "White-label", "Sub-workspaces", "Priority support"] },
];

export default async function BillingPage() {
  const session = await loadWorkspace();
  const live = session.live && session.workspace !== null;
  const workspace = live && session.workspace ? session.workspace : demoWorkspace;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Billing & usage"
        description={`${workspace.name} is on the ${workspace.plan} plan. Message fees are passed through at Meta rates.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current plan" value={workspace.plan} hint="Renews on 01 Jan 2027" />
        <StatCard label="Seats used" value="4 / 6" hint="2 seats available" accent="accent" />
        <StatCard label="Messages this cycle" value="6,412" hint="Of 10,000 included" accent="warning" />
        <StatCard label="Estimated next invoice" value={formatCurrency(187.4)} hint="Subscription + pass-through fees" accent="success" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Plans" subtitle="Change plan any time; proration is calculated daily" action={<Badge tone="success">No lock-in</Badge>} />
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            {PLANS.map((plan) => {
              const current = plan.name.toUpperCase() === workspace.plan;
              return (
                <div
                  key={plan.name}
                  className={
                    current
                      ? "rounded-xl border border-brand-500/60 bg-brand-50/50 p-4 ring-1 ring-brand-500/30 dark:bg-brand-900/20"
                      : "rounded-xl border border-[var(--border-subtle)] p-4"
                  }
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">{plan.name}</p>
                    {current ? <Badge tone="brand">Current</Badge> : null}
                  </div>
                  <p className="mt-1.5 text-xl font-semibold tracking-tight">
                    ${plan.price}
                    <span className="text-[11px] font-normal text-[var(--text-muted)]">/mo</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {plan.seats} seats · {plan.messages}
                  </p>
                  <ul className="mt-3 space-y-1 text-[11px] text-[var(--text-secondary)]">
                    {plan.features.map((f) => (
                      <li key={f}>• {f}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Usage this cycle" subtitle="Metered per workspace" />
            <div className="space-y-3 p-5">
              <Progress label="Messages" value={64} />
              <Progress label="Seats" value={67} tone="accent" />
              <Progress label="AI tokens" value={41} tone="success" />
              <Progress label="Storage" value={18} />
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Enterprise</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              SSO, custom data residency, dedicated infrastructure and a named solutions engineer. Priced per
              workspace, not per message.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
