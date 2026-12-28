import { Bell, Building2, KeyRound, ShieldCheck, Users } from "lucide-react";
import { Avatar, Badge, Button, Card, CardHeader, PageHeader, Progress } from "@/components/ui";
import { DataSourceBadge } from "@/components/data-source";
import { loadWorkspace } from "@/lib/api/server";
import { demoContacts, demoUser, demoWorkspace } from "@/lib/demo/data";

export const metadata = { title: "Settings" };

// Workspace identity is tenant-scoped, so render per request.
export const dynamic = "force-dynamic";

const MEMBERS = [
  { name: "Muhammad Hamid", role: "OWNER", email: "owner@nexoraflow.app", status: "Active" },
  { name: "Ayesha Khan", role: "ADMIN", email: "ayesha@nexoraflow.app", status: "Active" },
  { name: "Omar Farooq", role: "AGENT", email: "omar@nexoraflow.app", status: "Active" },
  { name: "Sara Malik", role: "ANALYST", email: "sara@nexoraflow.app", status: "Invited" },
];

const ROLES = ["OWNER", "ADMIN", "MANAGER", "AGENT", "ANALYST", "BILLING", "DEVELOPER", "VIEWER"];

export default async function SettingsPage() {
  const session = await loadWorkspace();
  const live = session.live && session.workspace !== null;

  const workspace = live && session.workspace
    ? {
        ...session.workspace,
        role: session.user?.role ?? demoWorkspace.role,
        whatsappNumber: "WhatsApp Cloud API",
        qualityRating: demoWorkspace.qualityRating,
        memberCount: demoWorkspace.memberCount,
      }
    : demoWorkspace;

  const currentUser = live && session.user
    ? { ...demoUser, name: session.user.name, email: session.user.email, role: session.user.role }
    : demoUser;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace"
        title="Settings"
        description="Workspace identity, team access and the defaults that apply to every automation."
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader title="Workspace profile" subtitle="Shown on outbound templates and invoices" />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {[
              ["Workspace name", workspace.name],
              ["Slug", workspace.slug],
              ["Plan", workspace.plan],
              ["Timezone", workspace.timezone],
              ["Currency", workspace.currency],
              ["WhatsApp number", workspace.whatsappNumber],
            ].map(([label, value]) => (
              <div key={label}>
                <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
                <p className="mt-1 text-sm">{value}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3">
            <p className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
              <ShieldCheck size={13} className="text-emerald-500" /> Number quality rating:{" "}
              <span className="font-medium">{workspace.qualityRating}</span>
            </p>
            <Button variant="secondary" size="sm">
              <Building2 size={13} /> Edit profile
            </Button>
          </div>
        </Card>

        <Card>
          <CardHeader title="Data & consent" subtitle="Applied workspace-wide" />
          <div className="space-y-3 p-5 text-xs">
            <Progress label="Contacts with consent proof" value={(demoContacts.filter((c) => c.consent === "OPTED_IN").length / demoContacts.length) * 100} tone="success" />
            <p className="leading-relaxed text-[var(--text-secondary)]">
              Consent events are append-only. Deleting a contact removes profile data but keeps a hashed suppression
              record so an opted-out number can never be re-added by accident.
            </p>
            <div className="flex items-center gap-2 rounded-xl bg-[var(--surface-muted)] p-3">
              <KeyRound size={13} className="shrink-0 text-[var(--text-secondary)]" />
              <span className="text-[var(--text-secondary)]">API keys are scoped per workspace and rotated on demand.</span>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Team" subtitle="Role-based access control with 8 preset roles" action={<Button size="sm"><Users size={13} /> Invite</Button>} />
        <ul className="divide-y divide-[var(--border-subtle)]">
          {MEMBERS.map((member) => (
            <li key={member.email} className="flex items-center gap-3 px-5 py-3">
              <Avatar name={member.name} tone={member.name === currentUser.name ? "indigo" : "teal"} size={34} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">
                  {member.name}
                  {member.name === currentUser.name ? <span className="ml-1.5 text-[11px] text-[var(--text-muted)]">(you)</span> : null}
                </p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">{member.email}</p>
              </div>
              <Badge tone={member.role === "OWNER" ? "brand" : member.role === "ADMIN" ? "info" : "neutral"}>{member.role}</Badge>
              <Badge tone={member.status === "Active" ? "success" : "warning"}>{member.status}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader title="Roles" subtitle="Permission matrix shipped with the platform" />
          <div className="flex flex-wrap gap-1.5 p-5">
            {ROLES.map((role) => (
              <span key={role} className="rounded-md border border-[var(--border-subtle)] px-2 py-1 font-mono text-[10px]">
                {role}
              </span>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader title="Notifications" subtitle="Per-user, per-channel" />
          <ul className="divide-y divide-[var(--border-subtle)] text-xs">
            {[
              ["Urgent conversation assigned to me", true],
              ["Service window about to close", true],
              ["Campaign finished or blocked", true],
              ["Weekly revenue digest", false],
            ].map(([label, on]) => (
              <li key={String(label)} className="flex items-center justify-between px-5 py-3">
                <span className="flex items-center gap-2 text-[var(--text-secondary)]">
                  <Bell size={12} /> {label}
                </span>
                <span className={on ? "text-emerald-600" : "text-[var(--text-muted)]"}>{on ? "On" : "Off"}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
