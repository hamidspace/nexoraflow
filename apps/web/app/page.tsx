import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  ChartNoAxesCombined,
  Check,
  GitBranch,
  Inbox,
  Layers,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Badge, Card } from "@/components/ui";

const MODULES = [
  { icon: Layers, title: "Multi-tenant core", body: "Workspaces, roles, seats and usage metering as the foundation, not an afterthought." },
  { icon: Inbox, title: "Shared inbox", body: "Assignment, internal notes, mentions and collision detection across every agent." },
  { icon: Users, title: "Customer 360", body: "Messages, deals, appointments and consent events on one timeline." },
  { icon: Bot, title: "Autonomous AI agents", body: "Sales, support and qualification agents with confidence gating and handoff." },
  { icon: GitBranch, title: "Workflow engine", body: "Delays, branches and approvals with an allowlisted action surface." },
  { icon: Megaphone, title: "Consent-aware campaigns", body: "Sending is blocked when opt-in is missing. Cost is estimated before send." },
  { icon: CalendarCheck, title: "Appointments", body: "Slot discovery, confirmations and reminders inside the same thread." },
  { icon: ChartNoAxesCombined, title: "Revenue analytics", body: "Attribute closed-won revenue to the conversation that created it." },
];

const PILLARS = [
  {
    icon: Sparkles,
    title: "AI Revenue Copilot",
    body: "An agent that knows the deal, drafts the next best action and writes it back to the CRM.",
    points: ["Deal-aware drafting", "Confidence thresholds", "Automatic CRM writes"],
  },
  {
    icon: ShieldCheck,
    title: "Consent as a gate",
    body: "Every outbound message passes a policy engine that blocks marketing without proof of opt-in.",
    points: ["Immutable consent ledger", "24-hour window tracking", "Cost estimate before send"],
  },
  {
    icon: ChartNoAxesCombined,
    title: "Attribution at the seam",
    body: "Most tools stop at 'message sent'. NexoraFlow follows the thread through to revenue.",
    points: ["Conversation to deal linkage", "Agent performance", "Campaign return"],
  },
];

const PLANS = [
  { name: "Starter", price: "$49", seats: "2 seats", highlight: false },
  { name: "Growth", price: "$149", seats: "6 seats", highlight: true },
  { name: "Business", price: "$399", seats: "20 seats", highlight: false },
  { name: "Agency", price: "$899", seats: "50 seats", highlight: false },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface)]/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Wordmark />
          <nav className="hidden items-center gap-7 text-sm text-[var(--text-secondary)] md:flex">
            <a href="#platform" className="hover:text-[var(--text-primary)]">Platform</a>
            <a href="#pillars" className="hover:text-[var(--text-primary)]">Why NexoraFlow</a>
            <a href="#pricing" className="hover:text-[var(--text-primary)]">Pricing</a>
            <Link href="/docs" className="hover:text-[var(--text-primary)]">Docs</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="hidden h-9 items-center rounded-lg px-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] sm:inline-flex"
            >
              Sign in
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-600 px-4 text-sm font-medium text-white shadow-sm shadow-brand-600/25 hover:bg-brand-700"
            >
              Open demo <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      <section className="grid-glow relative overflow-hidden border-b border-[var(--border-subtle)]">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28">
          <div className="max-w-3xl">
            <Badge tone="brand" dot className="mb-5">
              Built on the official WhatsApp Cloud API
            </Badge>
            <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
              The revenue operating system for
              <span className="bg-gradient-to-r from-brand-600 via-brand-500 to-teal-500 bg-clip-text text-transparent">
                {" "}WhatsApp conversations
              </span>
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)] sm:text-lg">
              NexoraFlow unifies the inbox, the CRM and autonomous AI agents in one multi-tenant
              platform — so a conversation that starts at 11pm still closes as revenue next week.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-medium text-white shadow-lg shadow-brand-600/25 hover:bg-brand-700"
              >
                Explore the live demo <ArrowRight size={16} />
              </Link>
              <Link
                href="/docs"
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] px-6 text-sm font-medium hover:bg-[var(--surface-muted)]"
              >
                Read the architecture
              </Link>
            </div>
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              Demo workspace runs on local data — no account, no credentials.
            </p>
          </div>

          <div className="mt-14 grid gap-4 sm:grid-cols-3">
            {[
              { value: "68%", label: "of first replies handled by AI" },
              { value: "74s", label: "median first response time" },
              { value: "100%", label: "of sends gated by consent policy" },
            ].map((stat) => (
              <Card key={stat.label} className="p-5">
                <p className="text-2xl font-semibold tracking-tight">{stat.value}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{stat.label}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="platform" className="border-b border-[var(--border-subtle)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-500">
            One platform, fifteen modules
          </p>
          <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Everything a WhatsApp revenue team needs, without stitching five vendors together
          </h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.title} className="p-5 transition-shadow hover:shadow-lg">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
                    <Icon size={17} />
                  </span>
                  <h3 className="mt-3.5 text-sm font-semibold">{mod.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{mod.body}</p>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section id="pillars" className="border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">
            Three differences that are structural, not cosmetic
          </h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Card key={pillar.title} className="flex flex-col p-6">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-teal-500 text-white">
                    <Icon size={18} />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{pillar.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{pillar.body}</p>
                  <ul className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-4">
                    {pillar.points.map((point) => (
                      <li key={point} className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                        <Check size={13} className="text-teal-500" /> {point}
                      </li>
                    ))}
                  </ul>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-b border-[var(--border-subtle)] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Pricing that scales with seats, not surprises</h2>
          <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
            Message costs are passed through at Meta rates with a live calculator — never bundled into an opaque margin.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <Card
                key={plan.name}
                className={
                  plan.highlight
                    ? "relative border-brand-500/60 p-6 ring-1 ring-brand-500/40"
                    : "p-6"
                }
              >
                {plan.highlight ? (
                  <span className="absolute -top-2.5 left-6 rounded-full bg-brand-600 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Most popular
                  </span>
                ) : null}
                <p className="text-sm font-semibold">{plan.name}</p>
                <p className="mt-2 text-3xl font-semibold tracking-tight">
                  {plan.price}
                  <span className="text-xs font-normal text-[var(--text-muted)]">/mo</span>
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{plan.seats} included</p>
                <Link
                  href="/billing"
                  className="mt-5 inline-flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] text-sm hover:bg-[var(--surface-muted)]"
                >
                  Compare plans
                </Link>
              </Card>
            ))}
          </div>
          <p className="mt-6 text-xs text-[var(--text-muted)]">
            Enterprise adds SSO, dedicated infrastructure and custom data residency.
          </p>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Start with the demo workspace. Ship your own numbers later.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--text-secondary)]">
            The demo contains a full inbox, pipeline, agent roster and campaign history so you can
            evaluate the product without onboarding a single number.
          </p>
          <Link
            href="/dashboard"
            className="mt-7 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-medium text-white hover:bg-brand-700"
          >
            Open the workspace <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <footer className="border-t border-[var(--border-subtle)] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 text-xs text-[var(--text-muted)] sm:flex-row sm:px-6">
          <Wordmark size={22} />
          <p>Built by Muhammad Hamid · NexoraFlow is an independent product, not affiliated with Meta.</p>
        </div>
      </footer>
    </div>
  );
}
