# Konnektly
**AI revenue copilot for WhatsApp.** A consent-aware CRM with a shared inbox, AI agents, workflows and campaigns.

## Why this exists
Most WhatsApp CRM tools treat consent as a checkbox in a settings page, then let a campaign blast through anyway. Konnektly treats the consent ledger as the primary data structure: every send is evaluated against opt-in proof, the 24-hour service window, template approval and suppression state *before* a request leaves the server.

## Repository layout
```
apps/
  web/                     Next.js 15 app (marketing site + workspace surfaces)
    app/
    components/
    lib/                     thin re-export shims over @nexoraflow/shared
  api/                       Express service (auth, inbox, contacts, WhatsApp webhooks)
    src/
      http/                  route table and error mapping
      repositories/          contracts + Prisma and in-memory implementations
      services/              inbox send path, webhook ingest, auth
      security/              webhook signature verification
    tests/                   policy, webhook and end-to-end HTTP suites
packages/
  shared/                    framework-free domain logic (policy, transport, AI, workflow, RBAC, tenancy)
  database/                  Prisma schema, generated client, seed
  ai-engine/                 reserved
  integrations/              reserved
  ui/                        reserved
  workflow-engine/           reserved
infrastructure/              reserved for deployment work
docs/research/               Phase 0 market, competitor and source-code audit
```

## Local development
Requirements: Node 22+, npm 10+

```bash
npm install
npm run build -w @nexoraflow/shared     # web and api consume the built package
npm run dev                             # web on :3000, api on :4000
```

Sign in at `/login` with `owner@konnektly.test` / `demo-password` once the API is up. Without it, every workspace page still renders the seeded dataset under a `Demo fallback` badge.

Web-specific environment (optional, defaults in brackets):

| Variable | Purpose |
| --- | --- |
| `API_URL` [`http://localhost:4000`] | Where the server components reach the API. |
| `SESSION_COOKIE_NAME` [`konnektly_session`] | Name of the httpOnly session cookie. |
| `COOKIE_SECURE` [`true` in production] | Set `false` to test `next start` over plain http on localhost. |

The API boots in one of two modes:

| Mode | When | Behaviour |
| --- | --- | --- |
| `in-memory` | `DATABASE_URL` unset | Seeded demo tenant, no database required. Used by the test suite. |
| `postgres` | `DATABASE_URL` set | Prisma repositories against the schema in `packages/database/prisma`. |

WhatsApp transport follows `WHATSAPP_DEMO_MODE`: with no app secret the API uses the demo outbox and never calls Meta. See [docs/API.md](docs/API.md) for the endpoint list.

## Database
```bash
cp .env.example .env                                  # set DATABASE_URL + AUTH_SECRET
npm run db:generate                                   # Prisma client
npm run db:push                                       # push schema to a dev database
npm run db:seed                                       # demo tenant, owner@konnektly.test
```

The seed is idempotent and recreates the same tenant, templates, contacts, consent records and conversation on every run. It is development-only: the seeded password is public.

## Verification
```bash
npm run typecheck     # web + shared + database + api
npm run test          # 23 API tests: send policy, webhook ingest, HTTP surface
npm run build         # shared -> database -> api -> web
```

## Safety model
| Concern | Mitigation |
| --- | --- |
| Remote code execution | Workflow nodes are chosen from an allowlist. |
| Runaway automation | Every run is capped at 200 steps. |
| Prompt injection | Seven pattern classes are stripped before the model sees a message. |
| Destructive AI actions | The tool catalog contains no payment, refund or delete operations. |
| Silent failures | Send attempts return a typed policy code that is logged with the conversation. |
| Cross-tenant leakage | Every query goes through `scopedWhere` / `assertWorkspaceScope`, and repositories require a workspace id on every read. |
| Forged webhooks | `X-Hub-Signature-256` is verified over the raw body with a timing-safe compare before parsing. |
| Replayed webhooks | `providerMessageId` is unique; Meta retries are counted as duplicates and never create a second message. |
| Unconsented marketing | The send path refuses marketing without an opt-in record, marketing to suppressed contacts, and any template that is not approved. |

Twenty security findings and eighteen pieces of technical debt from the previous build are documented in `docs/research/SOURCE_CODE_AUDIT.md`.

## Status
- [x] Phase 0 - research, competitor analysis, source audit
- [x] Phase 1 - monorepo scaffold, design system, domain libraries, Prisma schema
- [x] Phase 2 - marketing site and all workspace surfaces (static, seeded data)
- [x] Phase 3 - shared domain package, API service, database wiring, signed webhook ingest
- [x] Phase 3.5 - workspace UI reads the API (live data with an explicit demo fallback)
- [ ] Phase 4 - billing, agency white-label, public API

### Live data vs. demo data
The workspace surfaces that carry tenant data - shell, inbox, customers, settings, billing - read from the API on the server and never expose the API token to page scripts:

| Layer | Responsibility |
| --- | --- |
| `apps/web/lib/api/server.ts` | Authenticated server-side fetches with a 2.5s timeout; every loader returns a failure code instead of throwing. |
| `apps/web/app/api/session` | Exchanges credentials for a token and stores it in an httpOnly cookie. |
| `apps/web/app/api/send` | Proxies the policy-gated send path so the browser never holds a bearer token. |
| `apps/web/components/data-source.tsx` | Renders `Live API` or `Demo fallback` so no screen implies production traffic when there is none. |

Fallback rules: with no session, or with the API unreachable, pages render the seeded dataset from `apps/web/lib/demo/data.ts` and label themselves `Demo fallback`. A failed send shows the policy code returned by the API (`TEMPLATE_REQUIRED`, `OPT_IN_REQUIRED`, `SUPPRESSED`, ...).

Dashboard, pipeline, agents, workflows, campaigns, templates and analytics still render their seeded datasets; they are the remaining reads to wire.
