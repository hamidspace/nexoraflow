import Link from "next/link";
import { BookOpen, ExternalLink, FileText } from "lucide-react";
import { Wordmark } from "@/components/brand";
import { Badge, Card, CardHeader } from "@/components/ui";

export const metadata = { title: "Documentation" };

const REPO = "https://github.com/hamids-ai-automations/konnektly-ai-whatsapp-crm/blob/main/docs/research";

const DOCS = [
  ["MARKET_RESEARCH.md", "Market research", "Size, growth, buyer segments and pricing benchmarks for AI-assisted WhatsApp CRM."],
  ["COMPETITOR_ANALYSIS.md", "Competitor analysis", "Teardown of incumbent CRMs, inbox tools and AI copilots with pricing and gap analysis."],
  ["CUSTOMER_REQUIREMENTS.md", "Customer requirements", "Jobs-to-be-done, buying triggers and the objections that kill deals."],
  ["FEATURE_GAP_ANALYSIS.md", "Feature gap analysis", "What the legacy codebase did well, and what must be rebuilt differently."],
  ["SOURCE_CODE_AUDIT.md", "Source code audit", "626 lines of findings: 20 security issues and 18 pieces of technical debt from the original build."],
  ["PRODUCT_POSITIONING.md", "Product positioning", "The three differentiation pillars and the claim we refuse to make."],
  ["PRIORITIZATION_MATRIX.md", "Prioritization matrix", "Impact versus effort for every candidate feature, ranked for the first three releases."],
] as const;

export default function DocsPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--surface)]/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-5">
          <Link href="/">
            <Wordmark size={22} />
          </Link>
          <Link href="/dashboard" className="text-sm font-medium text-brand-600 hover:underline">
            Open demo workspace
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-12">
        <Badge tone="accent" dot>
          Research pack
        </Badge>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Documentation</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
          The build is driven by seven research documents. They are published in the repository, not hidden behind a
          login, because the positioning claims should be checkable.
        </p>

        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          {DOCS.map(([file, title, summary]) => (
            <a
              key={file}
              href={`${REPO}/${file}`}
              target="_blank"
              rel="noreferrer"
              className="group rounded-xl border border-[var(--border-subtle)] p-4 transition hover:border-brand-500/50 hover:bg-[var(--surface-muted)]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <FileText size={14} className="text-brand-600" /> {title}
                </span>
                <ExternalLink size={13} className="mt-0.5 shrink-0 text-[var(--text-muted)] group-hover:text-brand-600" />
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{summary}</p>
              <p className="mt-2 font-mono text-[10px] text-[var(--text-muted)]">docs/research/{file}</p>
            </a>
          ))}
        </div>

        <Card className="mt-8">
          <CardHeader title="How to read this" subtitle="Three documents answer 80% of the questions" />
          <ul className="space-y-2 p-5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <li className="flex gap-2">
              <BookOpen size={13} className="mt-0.5 shrink-0 text-brand-600" />
              <span>
                <strong className="text-[var(--text)]">PRODUCT_POSITIONING</strong> — why the consent ledger is the
                moat, and what the product explicitly does not do.
              </span>
            </li>
            <li className="flex gap-2">
              <BookOpen size={13} className="mt-0.5 shrink-0 text-brand-600" />
              <span>
                <strong className="text-[var(--text)]">SOURCE_CODE_AUDIT</strong> — the risk list that shaped the
                workflow engine and the AI tool allowlist.
              </span>
            </li>
            <li className="flex gap-2">
              <BookOpen size={13} className="mt-0.5 shrink-0 text-brand-600" />
              <span>
                <strong className="text-[var(--text)]">PRIORITIZATION_MATRIX</strong> — the release order, including
                what was deliberately pushed out.
              </span>
            </li>
          </ul>
        </Card>
      </main>
    </div>
  );
}
