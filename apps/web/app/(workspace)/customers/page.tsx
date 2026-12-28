import Link from "next/link";
import { Download, Filter, ShieldCheck, ShieldQuestion, ShieldX, Users } from "lucide-react";
import { Avatar, Badge, Button, Card, CardHeader, EmptyState, PageHeader, Progress, StatCard, statusTone } from "@/components/ui";
import { DataSourceBadge } from "@/components/data-source";
import { toDemoContact } from "@/lib/api/adapters";
import { loadContacts } from "@/lib/api/server";
import { demoContacts } from "@/lib/demo/data";
import { formatRelativeTime } from "@/lib/utils/format";

export const metadata = { title: "Customers" };

// Cookie-scoped tenant data: render per request.
export const dynamic = "force-dynamic";

const CONSENT_ICON = {
  OPTED_IN: ShieldCheck,
  UNKNOWN: ShieldQuestion,
  OPTED_OUT: ShieldX,
} as const;

const CONSENT_TONE = {
  OPTED_IN: "success",
  UNKNOWN: "warning",
  OPTED_OUT: "danger",
} as const;

export default async function CustomersPage() {
  const result = await loadContacts();
  const live = result.live && result.contacts.length > 0;
  const contacts = live ? result.contacts.map(toDemoContact) : demoContacts;

  const optedIn = contacts.filter((c) => c.consent === "OPTED_IN").length;
  const unknown = contacts.filter((c) => c.consent === "UNKNOWN").length;
  const customers = contacts.filter((c) => c.lifecycle === "CUSTOMER").length;
  const avgScore = contacts.length > 0 ? Math.round(contacts.reduce((s, c) => s + c.score, 0) / contacts.length) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Customer 360"
        title="Contacts"
        description="One timeline per contact: identity, lifecycle, consent proof, deals and every message."
        actions={
          <>
            <DataSourceBadge live={live} failure={result.failure} />
            <Button variant="secondary">
              <Filter size={14} /> Segments
            </Button>
            <Button>
              <Download size={14} /> Export CSV
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total contacts"
          value={String(contacts.length)}
          hint={live ? "Loaded from the workspace API" : "Demo dataset, 8 seeded records"}
        />
        <StatCard label="Opted in" value={`${optedIn}`} hint="Marketing-eligible with proof" />
        <StatCard label="Consent unknown" value={`${unknown}`} hint="Blocked from marketing sends" accent="warning" />
        <StatCard label="Average lead score" value={`${avgScore}`} hint={`${customers} converted customers`} accent="accent" />
      </div>

      <Card>
        <CardHeader
          title="All contacts"
          subtitle="Consent status gates every campaign audience automatically"
          action={
            <span className="inline-flex items-center gap-1 text-xs text-[var(--text-secondary)]">
              <Users size={13} /> {contacts.length} records
            </span>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[840px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-left text-[11px] uppercase tracking-wide text-[var(--text-muted)]">
                <th className="px-5 py-2.5 font-medium">Contact</th>
                <th className="px-3 py-2.5 font-medium">Lifecycle</th>
                <th className="px-3 py-2.5 font-medium">Consent</th>
                <th className="px-3 py-2.5 font-medium">Source</th>
                <th className="px-3 py-2.5 font-medium">Score</th>
                <th className="px-3 py-2.5 font-medium">Last seen</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {contacts.map((contact) => {
                const Icon = CONSENT_ICON[contact.consent];
                return (
                  <tr key={contact.id} className="transition-colors hover:bg-[var(--surface-muted)]">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={contact.name} size={32} tone="indigo" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{contact.name}</p>
                          <p className="truncate text-[11px] text-[var(--text-muted)]">
                            {contact.company} · {contact.phone}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <Badge tone={contact.lifecycle === "CUSTOMER" ? "success" : contact.lifecycle === "CHURNED" ? "danger" : "info"}>
                        {contact.lifecycle}
                      </Badge>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1.5">
                        <Badge tone={CONSENT_TONE[contact.consent]}>
                          <Icon size={11} /> {contact.consent.replace("_", " ")}
                        </Badge>
                        <span className="text-[10px] text-[var(--text-muted)]">{contact.consentSource}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3 text-xs text-[var(--text-secondary)]">{contact.country}</td>
                    <td className="px-3 py-3">
                      <div className="w-24">
                        <Progress value={contact.score} tone={contact.score >= 70 ? "success" : contact.score >= 40 ? "brand" : "warning"} />
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-[var(--text-secondary)]">{formatRelativeTime(contact.lastSeen)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {contacts.length === 0 ? <EmptyState title="No contacts" body="Import a CSV to populate the workspace." /> : null}
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Lifecycle stages" subtitle="Distribution across the funnel" />
          <div className="space-y-3 p-5">
            {["SUBSCRIBER", "LEAD", "MQL", "SQL", "OPPORTUNITY", "CUSTOMER", "CHURNED"].map((stage) => {
              const count = contacts.filter((c) => c.lifecycle === stage).length;
              return (
                <Progress
                  key={stage}
                  label={`${stage} (${count})`}
                  value={contacts.length > 0 ? (count / contacts.length) * 100 : 0}
                />
              );
            })}
          </div>
        </Card>
        <Card>
          <CardHeader title="Consent ledger" subtitle="Immutable audit trail" />
          <div className="space-y-3 p-5 text-xs">
            <p className="leading-relaxed text-[var(--text-secondary)]">
              Every opt-in and opt-out is stored as an append-only ConsentEvent with source, IP and timestamp.
              Campaign audiences are computed from this ledger at send time — not from a mutable flag.
            </p>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] p-3">
              <p className="font-medium">Why it matters</p>
              <p className="mt-1 text-[var(--text-secondary)]">
                A phone number can opt out twice; the ledger keeps both proofs so compliance reviews are one click.
              </p>
            </div>
            <Link href="/campaigns" className="inline-block font-medium text-brand-600 hover:underline">
              View campaign audiences
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
