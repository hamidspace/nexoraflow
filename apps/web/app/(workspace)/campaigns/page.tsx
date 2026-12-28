import Link from "next/link";
import { Calculator, Megaphone, ShieldAlert, ShieldCheck, Users } from "lucide-react";
import { Badge, Button, Card, CardHeader, PageHeader, Progress, StatCard, statusTone } from "@/components/ui";
import { demoCampaigns, demoRateCard, demoSamplePolicy } from "@/lib/demo/data";
import { formatCurrency, formatNumber } from "@/lib/utils/format";

export const metadata = { title: "Campaigns" };

export default function CampaignsPage() {
  const running = demoCampaigns.filter((c) => c.status === "RUNNING").length;
  const totalAudience = demoCampaigns.reduce((s, c) => s + c.audience, 0);
  const totalSpend = demoCampaigns.reduce((s, c) => s + c.cost, 0);
  const blocked = demoCampaigns.filter((c) => c.consentCoverage < 100).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Campaigns"
        title="Consent-aware broadcasts"
        description="Audience eligibility is computed from the consent ledger at send time, and cost is estimated before you commit."
        actions={
          <>
            <Link href="/templates">
              <Button variant="secondary">Templates</Button>
            </Link>
            <Button>
              <Megaphone size={14} /> New campaign
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Campaigns" value={String(demoCampaigns.length)} hint={`${running} running now`} />
        <StatCard label="Audience reach" value={formatNumber(totalAudience)} hint="Before consent filtering" accent="accent" />
        <StatCard label="Spend to date" value={formatCurrency(totalSpend)} hint="Template messages at Meta rates" accent="warning" />
        <StatCard label="Need review" value={String(blocked)} hint="Consent coverage below 100%" accent="danger" />
      </div>

      <Card>
        <CardHeader title="Your campaigns" subtitle="Every row shows what the policy engine will do at send time" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-left text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                <th className="px-5 py-2.5 font-medium">Campaign</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Template</th>
                <th className="px-3 py-2.5 font-medium">Audience</th>
                <th className="px-3 py-2.5 font-medium">Sent / replies</th>
                <th className="px-3 py-2.5 font-medium">Est. cost</th>
                <th className="px-3 py-2.5 font-medium">Consent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {demoCampaigns.map((c) => (
                <tr key={c.id} className="hover:bg-[var(--surface-muted)]">
                  <td className="px-5 py-3">
                    <p className="text-sm font-medium">{c.name}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {c.consentCoverage < 100 ? "Excluded contacts lack opt-in proof" : "Full consent coverage"}
                    </p>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={statusTone[c.status] ?? "neutral"}>{c.status}</Badge>
                  </td>
                  <td className="px-3 py-3 font-mono text-[11px] text-[var(--text-secondary)]">{c.template}</td>
                  <td className="px-3 py-3 tabular-nums">{formatNumber(c.audience)}</td>
                  <td className="px-3 py-3 tabular-nums text-xs text-[var(--text-secondary)]">
                    {formatNumber(c.sent)} / {formatNumber(c.replies)}
                  </td>
                  <td className="px-3 py-3 tabular-nums">{formatCurrency(c.cost)}</td>
                  <td className="px-3 py-3">
                    <div className="w-28">
                      <Progress
                        value={c.consentCoverage}
                        tone={c.consentCoverage >= 90 ? "success" : c.consentCoverage >= 70 ? "warning" : "danger"}
                        label={`${c.consentCoverage}%`}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Policy preflight"
            subtitle="What happens if this campaign is sent right now"
            action={<Badge tone="danger">Blocked</Badge>}
          />
          <div className="p-5">
            <div className="flex items-start gap-3 rounded-xl border border-rose-300/70 bg-rose-50 p-4 dark:border-rose-800/50 dark:bg-rose-900/20">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-300" />
              <div>
                <p className="text-sm font-medium text-rose-900 dark:text-rose-200">
                  {demoSamplePolicy.verdict}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-rose-800/80 dark:text-rose-200/80">
                  Contact {demoSamplePolicy.contactName} · category {demoSamplePolicy.category} · consent{" "}
                  {demoSamplePolicy.consent}. The policy engine returns this verdict before a single request leaves the
                  server, so nothing is charged and no rules are broken.
                </p>
              </div>
            </div>
            <ul className="mt-4 grid gap-2 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
              {[
                "Suppression list is checked first",
                "Opt-in proof required for MARKETING",
                "24-hour service window for free-form replies",
                "Approved templates only after the window closes",
                "Per-contact rate limit per window",
                "Human takeover blocks automation",
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2">
                  <ShieldCheck size={12} className="mt-0.5 shrink-0 text-teal-500" />
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          <CardHeader title="Cost calculator" subtitle="Meta template rates by market" action={<Calculator size={14} />} />
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {demoRateCard.map((rate) => (
              <li key={`${rate.country}-${rate.category}`} className="flex items-center justify-between px-5 py-2.5">
                <span className="text-[var(--text-secondary)]">
                  {rate.country} · {rate.category}
                </span>
                <span className="font-medium tabular-nums">${rate.rate.toFixed(4)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--border-subtle)] p-4 text-[11px] leading-relaxed text-[var(--text-muted)]">
            Cost is always quoted to the customer before send. NexoraFlow does not add a markup on message fees.
          </div>
          <div className="flex items-center gap-2 border-t border-[var(--border-subtle)] px-4 py-3 text-[11px] text-[var(--text-secondary)]">
            <Users size={12} /> Audience preview respects consent automatically.
          </div>
        </Card>
      </div>
    </div>
  );
}
