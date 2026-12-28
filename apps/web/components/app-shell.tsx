"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bot,
  ChevronDown,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquareCode,
  Settings,
  Users,
  Workflow,
} from "lucide-react";
import { DataSourceBadge } from "@/components/data-source";
import { Wordmark } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Badge, Progress } from "@/components/ui";
import { demoUser, demoWorkspace } from "@/lib/demo/data";
import { cn } from "@/lib/utils/format";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: Inbox, badge: "3" },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: BarChart3 },
  { href: "/agents", label: "AI Agents", icon: Bot, badge: "New" },
  { href: "/workflows", label: "Workflows", icon: Workflow },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone },
  { href: "/templates", label: "Templates", icon: MessageSquareCode },
];

const FOOTER_NAV = [
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/billing", label: "Billing", icon: CreditCard },
  { href: "/settings", label: "Settings", icon: Settings },
];

export type ShellWorkspace = {
  name: string;
  plan: string;
  whatsappNumber: string;
  qualityRating: string;
};

export type ShellUser = {
  name: string;
  role: string;
};

export function AppShell({
  children,
  workspace: shellWorkspace,
  user: shellUser,
  live = false,
}: {
  children: React.ReactNode;
  workspace?: ShellWorkspace;
  user?: ShellUser;
  live?: boolean;
}) {
  const pathname = usePathname();
  const workspace = shellWorkspace ?? demoWorkspace;
  const user = shellUser ?? demoUser;

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <div className="flex min-h-screen bg-[var(--surface-muted)]">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--surface)] lg:flex">
        <div className="flex h-16 items-center px-5">
          <Link href="/" aria-label="NexoraFlow home">
            <Wordmark />
          </Link>
        </div>

        <button
          type="button"
          className="mx-3 mb-3 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] px-3 py-2.5 text-left transition-colors hover:bg-[var(--surface-muted)]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-600 to-teal-500 text-xs font-bold text-white">
            ND
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium">{workspace.name}</span>
            <span className="block truncate text-[11px] text-[var(--text-muted)]">
              {workspace.plan} plan
            </span>
          </span>
          <ChevronDown size={14} className="text-[var(--text-muted)]" />
        </button>

        <nav className="thin-scroll flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                  active
                    ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]",
                )}
              >
                <Icon size={16} />
                <span className="flex-1">{item.label}</span>
                {item.badge ? (
                  <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}

          <div className="my-3 h-px bg-[var(--border-subtle)]" />

          {FOOTER_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                  active
                    ? "bg-brand-50 font-medium text-brand-700 dark:bg-brand-900/30 dark:text-brand-200"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]",
                )}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
              Monthly messages
            </span>
            <Badge tone="brand">68%</Badge>
          </div>
          <Progress value={68} />
          <p className="mt-2 text-[11px] text-[var(--text-muted)]">20,400 of 30,000 used</p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--surface)]/85 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <Wordmark size={26} />
          </div>

          <div className="hidden items-center gap-2 text-xs text-[var(--text-secondary)] lg:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-2.5 py-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {workspace.whatsappNumber}
              <span className="text-[var(--text-muted)]">· {workspace.qualityRating} quality</span>
            </span>
            <DataSourceBadge live={live} />
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] px-2 py-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-brand-600 to-teal-500 text-[10px] font-bold text-white">
                MH
              </span>
              <span className="hidden text-[12px] font-medium sm:block">{user.name}</span>
              <Badge tone="brand" className="hidden sm:inline-flex">
                {user.role}
              </Badge>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6">{children}</main>

        <nav className="sticky bottom-0 z-20 flex items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--surface)] px-2 py-2 lg:hidden">
          {NAV.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg px-3 py-1 text-[10px]",
                  active ? "text-brand-600" : "text-[var(--text-muted)]",
                )}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
