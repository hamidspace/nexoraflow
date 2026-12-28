import Link from "next/link";
import { DataSourceBadge } from "@/components/data-source";
import { InboxClient } from "@/components/inbox-client";
import { PageHeader } from "@/components/ui";
import { toDemoConversation } from "@/lib/api/adapters";
import { loadConversations } from "@/lib/api/server";
import { demoConversations, demoUser } from "@/lib/demo/data";

export const metadata = { title: "Inbox" };

// The inbox is per-tenant and cookie-scoped, so it must render per request.
export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const inbox = await loadConversations();
  const live = inbox.live && inbox.conversations.length > 0;

  const conversations = live
    ? inbox.conversations.map((conversation) =>
        toDemoConversation(conversation, inbox.messagesByConversation[conversation.id] ?? []),
      )
    : demoConversations;

  const open = conversations.filter((c) => c.status !== "RESOLVED").length;
  const unassigned = conversations.filter((c) => !c.assignee).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Shared inbox"
        title="Conversations"
        description={`${open} open threads · ${unassigned} unassigned · assignment, notes and AI drafts in one place.`}
        actions={
          <div className="flex items-center gap-2">
            <DataSourceBadge live={live} failure={inbox.failure} />
            {live ? null : (
              <Link
                href="/login"
                className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
              >
                Sign in for live data
              </Link>
            )}
          </div>
        }
      />
      <InboxClient
        conversations={conversations}
        currentUser={live ? "You" : demoUser.name}
        live={live}
      />
    </div>
  );
}
