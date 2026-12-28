"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui";

/**
 * Credentials form.
 *
 * Posts to /api/session, which exchanges the password for an API token and
 * stores it in an httpOnly cookie. Nothing is persisted in the browser beyond
 * the cookie itself.
 */
export function LoginForm({ defaultEmail = "" }: { defaultEmail?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;

    setPending(true);
    setError(null);

    try {
      const response = await fetch("/api/session", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        if (response.status === 401) setError("Those credentials were rejected.");
        else if (response.status === 503) setError("The API service is not reachable. Start apps/api, or use the demo workspace below.");
        else setError("Sign-in failed. Check the request and try again.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while contacting the session endpoint.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <form className="mt-6 space-y-3" onSubmit={submit}>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Work email</span>
          <span className="relative block">
            <Mail size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@konnektly.test"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </span>
        </label>
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Password</span>
          <span className="relative block">
            <Lock size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="h-10 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-muted)] pl-9 pr-3 text-sm outline-none focus:border-brand-500"
            />
          </span>
        </label>
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
          {pending ? "Signing in…" : "Continue"}
        </Button>
      </form>

      {error ? (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </p>
      ) : (
        <p className="mt-3 text-center text-[11px] text-[var(--text-muted)]">
          Sessions are stored in an httpOnly cookie; the API token never reaches page scripts.
        </p>
      )}
    </>
  );
}
