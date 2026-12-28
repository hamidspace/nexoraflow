# API service

The service lives in `apps/api` and is built on Express, Zod and the shared domain package. It is deliberately small: every business rule lives in `@nexoraflow/shared` or in a repository contract, so the HTTP layer only translates requests.

## Running

```bash
npm run build -w @nexoraflow/shared
npm run dev:api            # tsx watch, http://localhost:4000
```

Startup modes:

| Condition | Repositories | Notes |
| --- | --- | --- |
| `DATABASE_URL` set | `PrismaInboxRepository`, `PrismaAuthRepository` | Requires `npm run db:generate` first. |
| `DATABASE_URL` unset | `MemoryRepository`, `MemoryAuthRepository` | Demo tenant, demo credentials, no persistence. |

Transport selection is delegated to `createTransport()` in `@nexoraflow/shared`:

- no `WHATSAPP_APP_SECRET`, or `WHATSAPP_DEMO_MODE` not `false` -> `DemoTransport` records sends in memory;
- otherwise -> `CloudApiTransport` against `https://graph.facebook.com/<version>`.

Required environment for a real deployment: `AUTH_SECRET` (32+ chars), `DATABASE_URL`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_SYSTEM_TOKEN`, `WHATSAPP_GRAPH_VERSION`.

## Authentication

`POST /v1/auth/login` returns a signed session token. It is an HMAC-SHA256 token carrying `sub` (user), `wid` (workspace) and `role`; the server stores only its hash, so sessions can be revoked.

Send it as `Authorization: Bearer <token>` on every `/v1/*` call. Expiry and revocation are both enforced per request.

## Endpoints

| Method | Path | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | no | Liveness plus `demo` flag. No configuration is echoed. |
| POST | `/v1/auth/login` | no | `{ email, password, workspaceId? }` -> `{ token, user, workspace }`. |
| GET | `/v1/auth/me` | yes | Current user and role. |
| POST | `/v1/auth/logout` | yes | Reserved; cookie-based clients are not wired yet. |
| GET | `/v1/workspace` | yes | Workspace record for the token's workspace. |
| GET | `/v1/conversations` | yes | Workspace-scoped conversation list. |
| GET | `/v1/conversations/:id/messages` | yes | Messages for a conversation; a foreign id returns 404, not 403. |
| POST | `/v1/conversations/:id/messages` | yes | Send path. Body: `{ intent, category, body?, templateId?, variables? }`. |
| GET | `/v1/contacts?search=&limit=` | yes | Contact search within the workspace. |
| POST | `/v1/contacts` | yes | Creates a contact after the plan quota check. |
| GET | `/webhooks/whatsapp` | no | Meta subscription challenge. |
| POST | `/webhooks/whatsapp` | signature | Inbound messages and delivery statuses. |

## Send path

`POST /v1/conversations/:id/messages` never sends directly. It:

1. loads the send context through the repository (consent per category, suppression, last inbound, 24h outbound count, quiet hours, human takeover, template approval);
2. runs `evaluateSend()` from `@nexoraflow/shared`;
3. on rejection returns HTTP 422 with a typed code and writes a `message.blocked` audit entry - nothing is persisted as sent and the transport is never called;
4. on transport failure persists the message as `FAILED` and writes `message.failed`;
5. on success persists the outbound message, moves `lastMessageAt` and writes `message.sent`.

Representative policy codes: `SUPPRESSED`, `MISSING_MARKETING_CONSENT`, `OUTSIDE_SERVICE_WINDOW`, `TEMPLATE_REQUIRED`, `TEMPLATE_NOT_APPROVED`, `TEMPLATE_CATEGORY_MISMATCH`, `TEMPLATE_VARIABLES_UNRESOLVED`, `HUMAN_TAKEOVER`, `RATE_LIMIT`, `QUIET_HOURS`.

## Webhook handling

- `X-Hub-Signature-256` is compared against an HMAC of the **raw** body with a timing-safe equality check; unsigned or tampered deliveries get 401.
- The body is normalised by `parseWebhook()`; unknown shapes are ignored rather than throwing.
- A `phone_number_id` that no workspace owns is dropped (`ignored`).
- Idempotency is enforced on `providerMessageId`, so a Meta retry increments `duplicates` instead of creating a second message.
- Status callbacks update the stored message status (`sent`, `delivered`, `read`, `failed`).

## Web session boundary

The browser never receives the API token. Two Next.js route handlers sit in front of the service:

| Handler | Behaviour |
| --- | --- |
| `POST /api/session` | Calls `/v1/auth/login` and stores the token in an httpOnly, SameSite=Lax cookie. Forwards `401 invalid_credentials`; returns `503 api_unavailable` when the API is unreachable. |
| `DELETE /api/session` | Clears the cookie. |
| `POST /api/send` | Reads the cookie, calls `/v1/conversations/:id/messages` and forwards the policy status, code and reason unchanged. |

Server components call the API directly through `apps/web/lib/api/server.ts`; a request that fails or times out (2.5s) marks the page as `Demo fallback` instead of failing the render.

## Error shape

```json
{ "error": "send_blocked_by_policy", "code": "MISSING_MARKETING_CONSENT", "reason": "..." }
```

| Status | Meaning |
| --- | --- |
| 400 | Malformed request body (Zod). |
| 401 | Missing, invalid, expired or revoked session; bad webhook signature. |
| 404 | Resource not found inside the caller's workspace. |
| 422 | Policy rejection, with the decision code. |
| 502 | WhatsApp transport failure. |
| 500 | Unexpected error; no internal detail is returned. |

## Tests

```bash
npm run test -w @nexoraflow/api
```

- `tests/send-policy.test.ts` - consent, suppression, service window, template approval, variable count, rate limit, cross-tenant refusal.
- `tests/webhook.test.ts` - first delivery, retry de-duplication, unknown account, status callback, signature and challenge validation.
- `tests/http.test.ts` - boots the real Express app on an ephemeral port and exercises health, login, refusal codes, quota-aware endpoints and signed webhook ingest.
