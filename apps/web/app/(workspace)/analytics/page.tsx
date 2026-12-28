import { AreaChart, BarSeries, Donut } from "@/components/charts";
import { Card, CardHeader, PageHeader, Progress, StatCard } from "@/components/ui";
import { channelMix, demoCampaigns, demoConversations, demoDeals, revenueTrend } from "@/lib/demo/data";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

export const metadata = { title: "Analytics" };

const MIX_COLORS = ["#4f46e5", "#14b8a6", "#f59e0b"];

export default function AnalyticsPage() {
  const totalRevenue = revenueTrend.reduce((s, r) => s + r.revenue, 0);
  const totalConversations = revenueTrend.reduce((s, r) => s + r.conversations, 0);
  const avgOrder = totalRevenue / Math.max(demoDeals.length, 1);
  const aiShare = Math.round((demoConversations.filter((c) => c.aiHandled).length / demoConversations.length) * 100);
  const mixSegments = channelMix.map((c, i) => ({
    label: c.name,
    value: c.value,
    color: MIX_COLORS[i] ?? "#94a3b8",
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Analytics"
        title="Revenue & conversation analytics"
        description="Attribution is the point: every currency value below traces back to a conversation id."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (14 days)" value={formatCurrency(totalRevenue)} hint="Closed-won, attributed" />
        <StatCard label="Conversations" value={formatNumber(totalConversations)} hint="Inbound + outbound" accent="accent" />
        <StatCard label="Revenue per deal" value={formatCurrency(avgOrder)} hint="Across the demo book" accent="success" />
        <StatCard label="AI handled share" value={`${aiShare}%`} hint="Of sampled threads" accent="warning" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Revenue vs conversations" subtitle="Daily, last 14 days" />
          <div className="p-5">
            <AreaChart
              points={revenueTrend.map((r) => r.conversations)}
              labels={["Nov 18", "Nov 24", "Dec 01"]}
            />
            <div className="mt-6">
              <p className="mb-2 text-xs font-medium text-[var(--text-secondary)]">Revenue</p>
              <AreaChart
                points={revenueTrend.map((r) => r.revenue)}
                height={140}
                labels={["Nov 18", "Nov 24", "Dec 01"]}
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Channel mix" subtitle="Where conversations start" />
          <div className="p-5">
            <Donut centerValue={String(channelMix.length)} centerLabel="sources" segments={mixSegments} />
            <ul className="mt-4 space-y-2 text-xs">
              {mixSegments.map((segment) => (
                <li key={segment.label} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                    <span className="h-2 w-2 rounded-full" style={{ background: segment.color }} />
                    {segment.label}
                  </span>
                  <span className="tabular-nums font-medium">{segment.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Pipeline value by deal" subtitle="Compares booked value against AI fit score" />
          <div className="p-5">
            <BarSeries data={demoDeals.map((d) => ({ label: d.title.split(" ")[0], value: d.value }))} />
            <ul className="mt-5 grid gap-2 text-xs sm:grid-cols-2">
              {demoDeals.slice(0, 6).map((d) => (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] px-2.5 py-2"
                >
                  <span className="truncate text-[var(--text-secondary)]">{d.title}</span>
                  <span className="shrink-0 font-medium tabular-nums">
                    {formatCurrency(d.value, "USD", { compact: true })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader title="Campaign performance" subtitle="Reply rate by campaign" />
            <div className="space-y-3 p-5">
              {demoCampaigns.map((c) => (
                <Progress
                  key={c.id}
                  label={c.name.length > 22 ? c.name.slice(0, 22) + "..." : c.name}
                  value={c.sent > 0 ? (c.replies / c.sent) * 100 : 0}
                  tone={c.sent > 0 ? "accent" : "brand"}
                />
              ))}
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold">Attribution rule</p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              A deal is attributed to the conversation that first qualified it. Manual overrides are logged with the
              acting user, so revenue numbers survive an audit.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
