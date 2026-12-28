"use client";

import { useMemo, useState } from "react";
import {
  Check,
  Clock,
  Filter,
  MessageSquarePlus,
  Send,
  ShieldAlert,
  Sparkles,
  StickyNote,
  UserCheck,
} from "lucide-react";
import { Avatar, Badge, Button, EmptyState, statusTone } from "@/components/ui";
import type { DemoConversation } from "@/lib/demo/data";
import { cn, formatRelativeTime } from "@/lib/utils/format";

type FilterKey = "all" | "mine" | "unassigned" | "urgent" | "ai";

const FILTERS: Array<{ key: FilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "mine", label: "Assigned to me" },
  { key: "unassigned", label: "Unassigned" },
  { key: "urgent", label: "Urgent" },
  { key: "ai", label: "AI handled" },
];

export function InboxClient({
  conversations,
  currentUser,
  live = false,
}: {
  conversations: DemoConversation[];
  currentUser: string;
  live?: boolean;
}) {
  const [filter, setFilter] = useState<FilterKey>("all");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(conversations[0]?.id ?? "");
  const [notes, setNotes] = useState<Record<string, string[]>>({});
  const [draft, setDraft] = useState("");
  const [noteMode, setNoteMode] = useState(false);
  const [sentReplies, setSentReplies] = useState<Record<string, string[]>>({});
  const [assigned, setAssigned] = useState<Record<string, string | null>>({});
  const [resolved, setResolved] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const visible = useMemo(() => {
    return conversations.filter((conv) => {
      if (filter === "mine" && conv.assignee !== currentUser) return false;
      if (filter === "unassigned" && conv.assignee) return false;
      if (filter === "urgent" && conv.priority !== "URGENT") return false;
      if (filter === "ai" && !conv.aiHandled) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          conv.contactName.toLowerCase().includes(q) ||
          conv.lastSnippet.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [conversations, filter, query, currentUser]);

  const active = conversations.find((c) => c.id === selectedId) ?? visible[0] ?? conversations[0];
  const activeNotes = notes[active?.id ?? ""] ?? [];
  const activeReplies = sentReplies[active?.id ?? ""] ?? [];
  const assignee = assigned[active?.id ?? ""] ?? active?.assignee ?? null;
  const isResolved = resolved[active?.id ?? ""] ?? active?.status === "RESOLVED";

  // Policy rejections from the API are surfaced verbatim instead of being
  // swallowed: a blocked send is a result the operator needs to see.
  const send = async () => {
    if (!active || !draft.trim() || sending) return;

    if (noteMode) {
      setNotes((prev) => ({ ...prev, [active.id]: [...(prev[active.id] ?? []), draft.trim()] }));
      setDraft("");
      return;
    }

    if (!live) {
      setSentReplies((prev) => ({ ...prev, [active.id]: [...(prev[active.id] ?? []), draft.trim()] }));
      setDraft("");
      return;
    }

    setSending(true);
    setSendError(null);
    const text = draft.trim();

    try {
      const response = await fetch("/api/send", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId: active.id, body: text, category: "SERVICE" }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { code?: string; error?: string };
        setSendError(payload.code ?? payload.error ?? `send_failed_${response.status}`);
        return;
      }

      setSentReplies((prev) => ({ ...prev, [active.id]: [...(prev[active.id] ?? []), text] }));
      setDraft("");
    } catch {
      setSendError("network_error");
    } finally {
      setSending(false);
    }
  };

  if (!active) {
    return <EmptyState title="No conversations" body="The demo workspace has no threads yet." />;
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_300px]">
      {/* Thread list */}
      <div className="flex min-h-[520px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
        <div className="border-b border-[var(--border-subtle)] p-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 text-sm outline-none focus:border-brand-500"
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                  filter === f.key
                    ? "bg-brand-600 text-white"
                    : "bg-[var(--surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex-1 divide-y divide-[var(--border-subtle)] overflow-y-auto">
          {visible.length === 0 ? (
            <li>
              <EmptyState title="Nothing matches" body="Adjust the filter or clear the search query." />
            </li>
          ) : (
            visible.map((conv) => (
              <li key={conv.id}>
                <button
                  onClick={() => setSelectedId(conv.id)}
                  className={cn(
                    "flex w-full items-start gap-3 px-3.5 py-3 text-left transition-colors",
                    conv.id === active.id ? "bg-brand-50/70 dark:bg-brand-900/20" : "hover:bg-[var(--surface-muted)]",
                  )}
                >
                  <Avatar name={conv.contactName} tone={conv.avatarTone} size={34} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium">{conv.contactName}</p>
                      {conv.unread > 0 ? (
                        <span className="ml-auto inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-semibold text-white">
                          {conv.unread}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">{conv.lastSnippet}</p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <Badge tone={statusTone[conv.priority] ?? "neutral"}>{conv.priority}</Badge>
                      {conv.aiHandled ? <Badge tone="accent">AI</Badge> : null}
                      <span className="ml-auto text-[10px] text-[var(--text-muted)]">
                        {formatRelativeTime(conv.lastAt)}
                      </span>
                    </div>
                  </div>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>

      {/* Thread view */}
      <div className="flex min-h-[520px] flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)]">
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3">
          <Avatar name={active.contactName} tone={active.avatarTone} size={36} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{active.contactName}</p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {active.channel} · {assignee ? `assigned to ${assignee}` : "unassigned"}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Badge tone={statusTone[active.status] ?? "neutral"}>{isResolved ? "RESOLVED" : active.status}</Badge>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setAssigned((p) => ({ ...p, [active.id]: currentUser }))}
            >
              <UserCheck size={13} /> Assign to me
            </Button>
            <Button
              size="sm"
              variant={isResolved ? "secondary" : "primary"}
              onClick={() => setResolved((p) => ({ ...p, [active.id]: !isResolved }))}
            >
              <Check size={13} /> {isResolved ? "Reopen" : "Resolve"}
            </Button>
          </div>
        </div>

        {active.serviceWindowMinutes !== null ? (
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-muted)] px-4 py-2 text-[11px] text-[var(--text-secondary)]">
            <Clock size={12} />
            Service window closes in {Math.floor(active.serviceWindowMinutes / 60)}h{" "}
            {active.serviceWindowMinutes % 60}m — free-form replies allowed until then.
          </div>
        ) : (
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-rose-50 px-4 py-2 text-[11px] text-rose-700 dark:bg-rose-900/20 dark:text-rose-300">
            <ShieldAlert size={12} />
            24-hour service window closed — only approved templates can be sent.
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {active.messages.map((msg) => {
            const outbound = msg.direction === "outbound";
            const isNote = msg.author === "note";
            return (
              <div key={msg.id} className={cn("flex", outbound ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[78%] rounded-2xl px-3.5 py-2.5 text-sm",
                    isNote
                      ? "border border-amber-300/70 bg-amber-50 text-amber-900 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-100"
                      : outbound
                        ? msg.author === "ai"
                          ? "bg-teal-600 text-white"
                          : "bg-brand-600 text-white"
                        : "bg-[var(--surface-muted)]",
                  )}
                >
                  {isNote ? (
                    <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide">
                      <StickyNote size={10} /> internal note
                    </p>
                  ) : null}
                  <p className="whitespace-pre-line leading-relaxed">{msg.body}</p>
                  <p
                    className={cn(
                      "mt-1 text-[10px]",
                      outbound && !isNote ? "text-white/70" : "text-[var(--text-muted)]",
                    )}
                  >
                    {msg.author === "ai" ? "AI · " : msg.author === "agent" ? "Agent · " : ""}
                    {formatRelativeTime(msg.at)}
                    {msg.status ? ` · ${msg.status}` : ""}
                  </p>
                </div>
              </div>
            );
          })}

          {activeNotes.map((note, i) => (
            <div key={`note-${i}`} className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl border border-amber-300/70 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-100">
                <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide">
                  <StickyNote size={10} /> internal note · draft
                </p>
                {note}
              </div>
            </div>
          ))}

          {activeReplies.map((reply, i) => (
            <div key={`reply-${i}`} className="flex justify-end">
              <div className="max-w-[78%] rounded-2xl bg-brand-600 px-3.5 py-2.5 text-sm text-white">
                {reply}
                <p className="mt-1 text-[10px] text-white/70">Queued locally · demo does not send</p>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[var(--border-subtle)] p-3">
          <div className="mb-2 flex items-center gap-1.5">
            <button
              onClick={() => setNoteMode(false)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium",
                !noteMode ? "bg-brand-600 text-white" : "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
              )}
            >
              <MessageSquarePlus size={11} /> Reply
            </button>
            <button
              onClick={() => setNoteMode(true)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium",
                noteMode ? "bg-amber-500 text-white" : "bg-[var(--surface-muted)] text-[var(--text-secondary)]",
              )}
            >
              <StickyNote size={11} /> Internal note
            </button>
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={2}
              placeholder={noteMode ? "Only your team can see this note" : "Type a reply…"}
              className="min-h-[44px] flex-1 resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-sm outline-none focus:border-brand-500"
            />
            <Button onClick={() => void send()} disabled={sending}>
              <Send size={14} /> {noteMode ? "Save note" : sending ? "Sending…" : live ? "Send" : "Queue"}
            </Button>
          </div>
          {sendError ? (
            <p className="mt-1.5 text-[10px] font-medium text-rose-600 dark:text-rose-400">
              Send blocked by policy: {sendError}
            </p>
          ) : (
            <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">
              {live
                ? "Live mode: replies go through the WhatsApp policy check before transmission."
                : "Demo mode: replies are held in memory and never transmitted."}
            </p>
          )}
        </div>
      </div>

      {/* Contact + AI panel */}
      <div className="space-y-4">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">AI suggestion</p>
          <div className="mt-2 rounded-xl bg-brand-50/70 p-3 text-xs leading-relaxed text-brand-900 dark:bg-brand-900/25 dark:text-brand-100">
            <p className="mb-1 flex items-center gap-1 font-semibold">
              <Sparkles size={11} /> {active.aiHandled ? "Draft reply" : "Suggested next step"}
            </p>
            {active.aiSuggestion}
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
            <span>Confidence</span>
            <span className="font-medium">{Math.round(active.aiConfidence * 100)}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className={cn(
                "h-full rounded-full",
                active.aiConfidence >= 0.75 ? "bg-emerald-500" : active.aiConfidence >= 0.5 ? "bg-amber-500" : "bg-rose-500",
              )}
              style={{ width: `${active.aiConfidence * 100}%` }}
            />
          </div>
          <Button
            size="sm"
            variant="secondary"
            className="mt-3 w-full"
            onClick={() => setDraft(active.aiSuggestion)}
          >
            <Filter size={12} /> Use as draft
          </Button>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-raised)] p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">Thread facts</p>
          <dl className="mt-3 space-y-2 text-xs">
            {[
              ["Status", isResolved ? "RESOLVED" : active.status],
              ["Priority", active.priority],
              ["Unread", String(active.unread)],
              ["Channel", active.channel],
              ["Assigned", assignee ?? "Unassigned"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2">
                <dt className="text-[var(--text-secondary)]">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
