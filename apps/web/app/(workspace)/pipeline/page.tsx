import { ArrowRight, CalendarClock, Sparkles } from "lucide-react";
import { Badge, Card, CardHeader, EmptyState, PageHeader, Progress, StatCard } from "@/components/ui";
import { demoDeals, demoStages } from "@/lib/demo/data";
import { cn, formatCurrency } from "@/lib/utils/format";

export const metadata = { title: "Pipeline" };

const STAGE_ACCENT: Record<string, string> = {
  indigo: "border-t-indigo-500",
  sky: "border-t-sky-500",
  violet: "border-t-violet-500",
  amber: "border-t-amber-500",
  emerald: "border-t-emerald-500",
};

export default function PipelinePage() {
  const total = demoDeals.reduce((s, d) => s + d.value, 0);
  const won = demoDeals.filter((d) => d.stageId === "s5").reduce((s, d) => s + d.value, 0);
  const weighted = demoDeals.reduce((sum, deal) => {
    const stage = demoStages.find((s) => s.id === deal.stageId);
    return sum + (deal.value * (stage?.probability ?? 0)) / 100;
  }, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Revenue"
        title="Pipeline"
        description="Deals created from conversations, with AI fit scores and the exact next action."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pipeline value" value={formatCurrency(total, "USD", { compact: true })} hint={`${demoDeals.length} open deals`} />
        <StatCard label="Weighted forecast" value={formatCurrency(weighted, "USD", { compact: true })} hint="Stage probability applied" accent="accent" />
        <StatCard label="Won this period" value={formatCurrency(won)} hint="Attributed to WhatsApp" accent="success" />
        <StatCard label="Average AI score" value={String(Math.round(demoDeals.reduce((s, d) => s + d.aiScore, 0) / demoDeals.length))} hint="Fit signal across the board" accent="warning" />
      </div>

      <div className="grid gap-3 xl:grid-cols-5">
        {demoStages.map((stage) => {
          const deals = demoDeals.filter((d) => d.stageId === stage.id);
          const value = deals.reduce((s, d) => s + d.value, 0);
          return (
            <div
              key={stage.id}
              className={cn(
                "flex flex-col gap-3 rounded-2xl border border-t-2 border-[var(--border-subtle)] bg-[var(--surface-raised)] p-3",
                STAGE_ACCENT[stage.color] ?? "border-t-brand-500",
              )}
            >
              <div>
                <p className="text-xs font-semibold">{stage.name}</p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {formatCurrency(value, "USD", { compact: true })} · {stage.probability}%
                </p>
              </div>
              <div className="space-y-2">
                {deals.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-[var(--border-subtle)] px-2 py-4 text-center text-[11px] text-[var(--text-muted)]">
                    Empty
                  </p>
                ) : (
                  deals.map((deal) => (
                    <div key={deal.id} className="rounded-xl border border-[var(--border-subtle)] p-2.5">
                      <p className="text-xs font-medium leading-snug">{deal.title}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{deal.contact}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-[11px] font-semibold">{formatCurrency(deal.value, "USD", { compact: true })}</span>
                        <Badge tone={deal.aiScore >= 75 ? "success" : deal.aiScore >= 55 ? "info" : "warning"}>
                          {deal.aiScore}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Deal book" subtitle="Next action is generated from the last conversation turn" />
          <ul className="divide-y divide-[var(--border-subtle)]">
            {demoDeals.map((deal) => (
              <li key={deal.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{deal.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <span>{deal.owner}</span>
                    <span>·</span>
                    <span>{deal.source}</span>
                  </p>
                </div>
                <div className="hidden items-center gap-1.5 text-[11px] text-[var(--text-secondary)] sm:flex">
                  <CalendarClock size={12} /> {deal.nextAction}
                </div>
                <div className="w-20">
                  <Progress value={deal.aiScore} tone={deal.aiScore >= 75 ? "success" : "brand"} />
                </div>
                <p className="w-16 text-right text-sm font-semibold">{formatCurrency(deal.value, "USD", { compact: true })}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader title="Forecast by stage" subtitle="Weighted contribution" />
          <div className="space-y-3 p-5">
            {demoStages.map((stage) => {
              const value = demoDeals.filter((d) => d.stageId === stage.id).reduce((s, d) => s + d.value, 0);
              const weightedValue = (value * stage.probability) / 100;
              return (
                <div key={stage.id}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="text-[var(--text-secondary)]">{stage.name}</span>
                    <span className="tabular-nums font-medium">{formatCurrency(weightedValue, "USD", { compact: true })}</span>
                  </div>
                  <Progress value={total ? (value / total) * 100 : 0} />
                </div>
              );
            })}
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-brand-50/70 p-3 text-[11px] leading-relaxed text-brand-900 dark:bg-brand-900/25 dark:text-brand-100">
              <Sparkles size={13} className="mt-0.5 shrink-0" />
              <span>
                The copilot flags deals with no reply in 48h and drafts a re-open message using an approved template.{" "}
                <ArrowRight size={11} className="inline" /> see Campaigns.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {demoDeals.length === 0 ? <EmptyState title="Pipeline is empty" body="Deals are created automatically from qualified conversations." /> : null}
    </div>
  );
}
