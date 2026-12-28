import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Bot,
  Clock,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { AreaChart, Donut, SparkArea } from "@/components/charts";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  PageHeader,
  Progress,
  StatCard,
  statusTone,
} from "@/components/ui";
import {
  demoActivities,
  demoCampaigns,
  demoConversations,
  demoDeals,
  demoKpis,
  demoStages,
  revenueTrend,
} from "@/lib/demo/data";
import { formatCurrency, formatRelativeTime } from "@/lib/utils/format";

type Kpi = (typeof demoKpis)[number];

const formatKpi = (kpi: Kpi) => {
  const value = (kpi as { value: number }).value;
  switch ((kpi as { format?: string }).format) {
    case "currency":
      return formatCurrency(value, "USD");
    case "percent":
      return `${value.toFixed(1)}%`;
    case "seconds":
      return `${value}s`;
    default:
      return String(value);
  }
};

export const metadata = { title: "Overview" };

export default function DashboardPage() {
  const openDeals = demoDeals.filter((d) => d.stageId !== "s5");
  const won = demoDeals.filter((d) => d.stageId === "s5");
  const openValue = openDeals.reduce((sum, d) => sum + d.value, 0);
  const wonValue = won.reduce((sum, d) => sum + d.value, 0);
  const urgent = demoConversations.filter((c) => c.priority === "URGENT").length;
  const closingWindow = demoConversations.filter((c) => c.serviceWindowMinutes !== null && c.serviceWindowMinutes < 120);

  const stageTotals = demoStages.map((stage) => ({
    ...stage,
    total: demoDeals.filter((d) => d.stageId === stage.id).reduce((s, d) => s + d.value, 0),
    count: demoDeals.filter((d) => d.stageId === stage.id).length,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Demo workspace"
        title="Good morning, Muhammad"
        description="Three threads need attention, two service windows close within the hour, and one campaign is blocked on consent."
        actions={
          <>
            <Link href="/inbox">
              <Button variant="secondary">Open inbox</Button>
            </Link>
            <Link href="/agents">
              <Button>
                <Sparkles size={15} /> Ask the copilot
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {demoKpis.map((kpi) => (
          <StatCard
            key={kpi.label}
            label={kpi.label}
            value={formatKpi(kpi)}
            delta={kpi.delta}
            hint={kpi.hint}
          />
        ))}
      </div>

      {(urgent > 0 || closingWindow.length > 0) && (
        <Card className="border-amber-300/70 bg-amber-50/60 p-4 dark:border-amber-700/40 dark:bg-amber-900/15">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div className="min-w-0">
              <p className="text-sm font-medium">
                {urgent} urgent thread{urgent === 1 ? "" : "s"} and {closingWindow.length} closing service window
                {closingWindow.length === 1 ? "" : "s"}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Free-form replies stop when the 24-hour window closes — after that only approved templates are
                permitted.{" "}
                <Link href="/inbox" className="font-medium text-brand-600 hover:underline">
                  Review now
                </Link>
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Revenue trend"
            subtitle="Closed-won revenue attributed to WhatsApp conversations"
            action={
              <Badge tone="success">
                <TrendingUp size={12} /> +18.4% MTD
              </Badge>
            }
          />
          <div className="p-5">
            <div className="mb-4 flex flex-wrap items-end gap-6">
              <div>
                <p className="text-xs text-[var(--text-muted)]">This period</p>
                <p className="text-2xl font-semibold tracking-tight">{formatCurrency(58_450)}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">Conversations</p>
                <p className="text-2xl font-semibold tracking-tight">2,491</p>
              </div>
              <div className="ml-auto hidden sm:block">
                <SparkArea data={revenueTrend.map((r) => r.revenue)} />
              </div>
            </div>
            <AreaChart
              points={revenueTrend.map((r) => r.revenue)}
              labels={["Nov 18", "Nov 24", "Dec 01"]}
            />
          </div>
        </Card>

        <Card>
          <CardHeader title="Conversation mix" subtitle="Last 14 days" />
          <div className="p-5">
            <Donut
              centerValue="62%"
              centerLabel="inbound"
              segments={[
                { label: "Inbound", value: 62, color: "#4f46e5" },
                { label: "AI outbound", value: 23, color: "#14b8a6" },
                { label: "Campaign", value: 15, color: "#f59e0b" },
              ]}
            />
            <div className="mt-5 space-y-3 border-t border-[var(--border-subtle)] pt-4">
              <Progress label="AI resolution rate" value={68.3} tone="accent" />
              <Progress label="Consent coverage" value={91} tone="success" />
              <Progress label="SLA within target" value={87} />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Conversations needing attention"
            subtitle="Sorted by priority and window expiry"
            action={
              <Link href="/inbox" className="text-xs font-medium text-brand-600 hover:underline">
                View all
              </Link>
            }
          />
          <ul className="divide-y divide-[var(--border-subtle)]">
            {demoConversations.slice(0, 4).map((conv) => (
              <li key={conv.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-teal-500 text-[11px] font-semibold text-white">
                  {conv.contactName.split(" ").map((p) => p[0]).join("")}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">{conv.contactName}</p>
                    <Badge tone={statusTone[conv.priority] ?? "neutral"}>{conv.priority}</Badge>
                    {conv.aiHandled ? <Badge tone="accent">AI</Badge> : null}
                  </div>
                  <p className="truncate text-xs text-[var(--text-secondary)]">{conv.lastSnippet}</p>
                </div>
                <div className="hidden shrink-0 text-right sm:block">
                  <p className="text-[11px] text-[var(--text-muted)]">{formatRelativeTime(conv.lastAt)}</p>
                  {conv.serviceWindowMinutes !== null ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                      <Clock size={11} /> {Math.floor(conv.serviceWindowMinutes / 60)}h{" "}
                      {conv.serviceWindowMinutes % 60}m left
                    </p>
                  ) : (
                    <p className="mt-0.5 text-[11px] text-rose-600">window closed</p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Activity" subtitle="Automated and human actions" />
          <ul className="space-y-3.5 p-5">
            {demoActivities.map((activity) => (
              <li key={activity.id} className="flex gap-3">
                <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--surface-muted)] text-[var(--text-secondary)]">
                  {activity.actor.includes("Copilot") || activity.actor.includes("Qualifier") ? (
                    <Bot size={12} />
                  ) : activity.actor.includes("Policy") ? (
                    <ShieldCheck size={12} />
                  ) : (
                    <MessageSquare size={12} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-xs leading-relaxed">
                    <span className="font-medium">{activity.actor}</span>{" "}
                    <span className="text-[var(--text-secondary)]">{activity.action}</span>{" "}
                    <span className="font-medium">{activity.target}</span>
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                    {formatRelativeTime(activity.at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Pipeline by stage"
            subtitle={`${formatCurrency(openValue)} open · ${formatCurrency(wonValue)} won`}
            action={
              <Link href="/pipeline" className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:underline">
                Open pipeline <ArrowUpRight size={12} />
              </Link>
            }
          />
          <div className="grid gap-3 p-5 sm:grid-cols-5">
            {stageTotals.map((stage) => (
              <div key={stage.id} className="rounded-xl border border-[var(--border-subtle)] p-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                  {stage.name}
                </p>
                <p className="mt-1.5 text-sm font-semibold">{formatCurrency(stage.total, "USD", { compact: true })}</p>
                <p className="text-[11px] text-[var(--text-secondary)]">{stage.count} deals</p>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Campaign health" subtitle="Consent coverage per audience" />
          <ul className="divide-y divide-[var(--border-subtle)]">
            {demoCampaigns.map((campaign) => (
              <li key={campaign.id} className="px-5 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-xs font-medium">{campaign.name}</p>
                  <Badge tone={statusTone[campaign.status] ?? "neutral"}>{campaign.status}</Badge>
                </div>
                <div className="mt-2">
                  <Progress
                    value={campaign.consentCoverage}
                    tone={campaign.consentCoverage >= 90 ? "success" : campaign.consentCoverage >= 70 ? "warning" : "danger"}
                    label="consent coverage"
                  />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
