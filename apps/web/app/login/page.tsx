import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { LoginForm } from "@/components/login-form";
import { Badge, Card } from "@/components/ui";

export const metadata = { title: "Sign in" };

// The form's state depends on whether the API is reachable, so no prerender.
export const dynamic = "force-dynamic";

export default function LoginPage() {
  const defaultEmail = process.env.SEED_OWNER_EMAIL ?? "";

  return (
    <div className="grid-glow flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Wordmark size={30} />
        </div>
        <Card className="p-6">
          <Badge tone="brand" dot>
            Workspace access
          </Badge>
          <h1 className="mt-3 text-xl font-semibold tracking-tight">Sign in to your workspace</h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            Credentials are verified by the API service. Without it, the demo workspace stays available with seeded
            data.
          </p>

          <LoginForm defaultEmail={defaultEmail} />

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span className="text-[11px] text-[var(--text-muted)]">or</span>
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
          </div>

          <Link
            href="/dashboard"
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] text-sm font-medium hover:bg-[var(--surface-muted)]"
          >
            Open the demo workspace <ArrowRight size={14} />
          </Link>
        </Card>
        <p className="mt-4 text-center text-[11px] text-[var(--text-muted)]">
          <Link href="/" className="hover:underline">
            Back to the marketing site
          </Link>
        </p>
      </div>
    </div>
  );
}
