import { FileCheck2, MessageSquareText } from "lucide-react";
import { Badge, Card, CardHeader, PageHeader, StatCard } from "@/components/ui";
import { demoTemplates } from "@/lib/demo/data";
import { formatRelativeTime } from "@/lib/utils/format";

export const metadata = { title: "Templates" };

export default function TemplatesPage() {
  const approved = demoTemplates.filter((t) => t.status === "APPROVED").length;
  const marketing = demoTemplates.filter((t) => t.category === "MARKETING").length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Messaging"
        title="Templates"
        description="Meta-approved message templates. Approval status is read from WhatsApp and cached locally; sending is blocked while pending."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Templates" value={String(demoTemplates.length)} hint="Across all categories" />
        <StatCard label="Approved" value={String(approved)} hint="Usable immediately" accent="success" />
        <StatCard label="Marketing" value={String(marketing)} hint="Require explicit opt-in" accent="warning" />
        <StatCard label="Pending review" value={String(demoTemplates.length - approved)} hint="Blocked from campaigns" accent="danger" />
      </div>

      <Card>
        <CardHeader title="Template library" subtitle="Category drives the consent rule that applies" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-left text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                <th className="px-5 py-2.5 font-medium">Name</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 font-medium">Language</th>
                <th className="px-3 py-2.5 font-medium">Status</th>
                <th className="px-3 py-2.5 font-medium">Last used</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {demoTemplates.map((t) => (
                <tr key={t.id} className="hover:bg-[var(--surface-muted)]">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-2 font-mono text-xs">
                      <MessageSquareText size={13} className="text-[var(--text-muted)]" /> {t.name}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={t.category === "MARKETING" ? "warning" : "info"}>{t.category}</Badge>
                  </td>
                  <td className="px-3 py-3 text-xs uppercase text-[var(--text-secondary)]">{t.language}</td>
                  <td className="px-3 py-3">
                    <Badge tone={t.status === "APPROVED" ? "success" : t.status === "PENDING" ? "warning" : "danger"}>
                      {t.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-xs text-[var(--text-secondary)]">
                    {t.lastUsed ? formatRelativeTime(t.lastUsed) : "Never"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <FileCheck2 size={18} className="text-brand-600" />
          <p className="mt-3 text-sm font-semibold">Approval is not a checkbox</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            A template that Meta rejects cannot be smuggled into a campaign: the policy engine verifies status and
            category match on every send, and category mismatch is a hard block rather than a warning.
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm font-semibold">Variable safety</p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Unresolved variables fail the send before a request is made. This prevents the classic
            &quot;Hi {"{{1}}"}&quot; leak that gets numbers quality-rated down.
          </p>
        </Card>
      </div>
    </div>
  );
}
