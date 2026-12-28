import type { ReactNode } from "react";
import { cn } from "@/lib/utils/format";

/* ---------------------------------------------------------------------------
   Shared presentational primitives. Kept dependency-free and server-rendered
   so pages stay fast and there is a single visual language across modules.
--------------------------------------------------------------------------- */

export function Card({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section" | "article" | "li";
}) {
  return (
    <Tag
      className={cn(
        "rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] shadow-[var(--shadow-card)]",
        className,
      )}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
        {subtitle ? <p className="mt-1 text-xs text-[var(--text-secondary)]">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

const TONES = {
  neutral: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  brand: "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200",
  success: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  warning: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  danger: "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  info: "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  accent: "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
} as const;

export type Tone = keyof typeof TONES;

export function Badge({
  children,
  tone = "neutral",
  dot = false,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        TONES[tone],
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {children}
    </span>
  );
}

export function Avatar({
  name,
  tone = "indigo",
  size = 36,
}: {
  name: string;
  tone?: string;
  size?: number;
}) {
  const palette: Record<string, string> = {
    indigo: "from-indigo-500 to-violet-500",
    teal: "from-teal-500 to-emerald-500",
    violet: "from-violet-500 to-fuchsia-500",
    amber: "from-amber-500 to-orange-500",
    rose: "from-rose-500 to-pink-500",
    sky: "from-sky-500 to-cyan-500",
  };
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-semibold text-white",
        palette[tone] ?? palette.indigo,
      )}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      aria-hidden
    >
      {initials}
    </span>
  );
}

export function StatCard({
  label,
  value,
  delta,
  hint,
  accent = "brand",
}: {
  label: string;
  value: string;
  delta?: number;
  hint?: string;
  accent?: Tone;
}) {
  const positive = (delta ?? 0) >= 0;
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-muted)]">{label}</p>
        {typeof delta === "number" ? (
          <Badge tone={positive ? "success" : "danger"}>
            {positive ? "+" : ""}
            {delta.toFixed(1)}%
          </Badge>
        ) : null}
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight">{value}</p>
      {hint ? <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{hint}</p> : null}
      <div className={cn("mt-4 h-1 w-12 rounded-full", TONES[accent])} />
    </Card>
  );
}

export function Progress({
  value,
  tone = "brand",
  label,
}: {
  value: number;
  tone?: "brand" | "accent" | "warning" | "danger" | "success";
  label?: string;
}) {
  const bar = {
    brand: "bg-brand-500",
    accent: "bg-teal-500",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
    success: "bg-emerald-500",
  }[tone];

  return (
    <div>
      {label ? (
        <div className="mb-1.5 flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span>{label}</span>
          <span className="tabular-nums">{Math.round(value)}%</span>
        </div>
      ) : null}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
        <div
          className={cn("h-full rounded-full transition-all", bar)}
          style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        />
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-500">{eyebrow}</p>
        ) : null}
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h1>
        {description ? (
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-secondary)]">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  type = "button",
  onClick,
  disabled = false,
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
}) {
  const variants = {
    primary:
      "bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20",
    secondary:
      "border border-[var(--border-subtle)] bg-[var(--surface-raised)] hover:bg-[var(--surface-muted)]",
    ghost: "hover:bg-[var(--surface-muted)] text-[var(--text-secondary)]",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
  };
  const sizes = { sm: "h-8 px-3 text-xs", md: "h-9 px-4 text-sm" };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors",
        disabled && "opacity-50 pointer-events-none",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="max-w-sm text-xs text-[var(--text-secondary)]">{body}</p>
    </div>
  );
}

export const statusTone: Record<string, Tone> = {
  OPEN: "info",
  PENDING: "warning",
  SNOOZED: "neutral",
  RESOLVED: "success",
  URGENT: "danger",
  HIGH: "warning",
  NORMAL: "neutral",
  LOW: "neutral",
  DRAFT: "neutral",
  SCHEDULED: "info",
  RUNNING: "accent",
  PAUSED: "warning",
  COMPLETED: "success",
  CANCELED: "neutral",
  APPROVED: "success",
  REJECTED: "danger",
  PENDING_APPROVAL: "warning",
  ACTIVE: "success",
};
