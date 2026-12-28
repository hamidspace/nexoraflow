# CUSTOMER_REQUIREMENTS — Pain Points, Requirements, User Stories and Acceptance Criteria

**Status:** Phase 0 research deliverable
**Compilation date:** 2026-12-01
**Sources:** `Research.txt` (S1), `Pormpt.txt` §1–4 and §10 (S2)
**Downstream consumers:** `FEATURE_GAP_ANALYSIS.md`, `PRODUCT_POSITIONING.md`, `PRIORITIZATION_MATRIX.md`

---

## 0. Conventions

| Label | Meaning |
| --- | --- |
| **FACT** | Stated in a source file (reference given). |
| **ANALYSIS** | Author's inference. |
| **unverified** / **to be verified by live research** | Not in sources; must be researched before being used as a claim or a number. |

**Requirement ID scheme:** `REQ-<domain>-<n>`; domains: `LEAD`, `INBOX`, `CRM`, `ATTR`, `AUTO`, `AI`, `CAMP`, `COMP`, `COST`, `BILL`, `PLAT`, `AGENCY`, `DATA`, `NFR`.

**Priority scheme:**

| Priority | Meaning |
| --- | --- |
| **P0** | Required for the product to be lawful/sellable at all (platform compliance, tenant isolation, data integrity). |
| **P1** | Required for the core value proposition claimed in S1 §3. |
| **P2** | Valuable, deferred without breaking the proposition. |

**Traceability:** every requirement cites the pain point (P1–P8) and/or differentiator (D1–D5 in S1 §3) it serves, plus the module (A–O in S1 §4).

---

## 1. Personas used for user stories (ANALYSIS)

The sources name 14 target segments [S2 §3.1] but do not describe personas. The following are analytical constructs, each anchored to a sourced segment, and are deliberately generic so requirements stay segment-neutral.

| Persona | Segment anchor | Primary jobs-to-be-done | Sourced pain linkage |
| --- | --- | --- | --- |
| **Owner (SMB)** | Small and medium businesses; ecommerce stores | Stop losing paid-for inquiries; know what marketing produced revenue | P1, P3, P5 |
| **Sales agent** | B2B sales organizations | Work a queue without duplicating colleagues; see who already replied | P2, P7 |
| **Support agent** | Customer support departments | Answer repetitive questions fast; escalate cleanly | P6, P7 |
| **Marketer** | Marketing agencies; digital marketing consultants | Launch campaigns that are consented and costed | P8, P4 |
| **Agency owner** | Marketing agencies; consultants | Run many client workspaces under one brand, bill them profitably | P5, D5 |
| **Compliance/ops owner** | Regulated and multi-location businesses | Prove consent, avoid number restrictions, produce audit trails | P8 |

> **Caveat:** no sourced data exists on persona distribution, seat counts, or role names used by buyers. All persona-level prioritisation in `PRIORITIZATION_MATRIX.md` is judgement, not measurement.

---

## 2. Pain-point catalogue (FACT)

**FACT [S1 §1; S2 §1]** — the source presents these as recurring real-world problems, with product opportunities:

| ID | Pain (as stated) | Stated opportunity | Public evidence cited in S1 |
| --- | --- | --- | --- |
| **P1** | Lost customer inquiries | AI lead detection + follow-up reminders | Reddit 2026-02-27 "Managing 3k+ WhatsApp chats monthly. Everything gets messy." |
| **P2** | Multiple agents reply to the same person | Conversation ownership + collision prevention | Reddit 2026-06-08 "Team of 3 sharing one phone for customer chats, we're losing orders." |
| **P3** | Poor sales tracking | Integrated deal pipeline + revenue attribution | Reddit 2026-05-28 "How do you guys manage your sales workflows on WhatsApp?" |
| **P4** | Complicated automation | Visual no-code workflow builder | (no direct citation) |
| **P5** | Expensive enterprise CRM systems | Flexible SMB and agency subscriptions | Reddit 2026-11-13 "Frustrated with Zoho CRM… looking for alternatives" |
| **P6** | Repetitive customer questions | AI support and sales agents | (no direct citation) |
| **P7** | Poor customer context | Unified customer timeline + AI summaries | (no direct citation) |
| **P8** | Difficult campaign management | Consent-aware campaign orchestration | Reddit 2025-11-04 "Anyone else overwhelmed managing customers and team communication?" |

**FACT [S1 §3]** — five differentiators the requirements must actually deliver: D1 Autonomous AI Workforce, D2 Customer Intelligence, D3 AI Revenue Pipeline, D4 Campaign Intelligence, D5 Agency Reseller OS.

---

## 3. Requirements

### 3.1 Lead capture and follow-up (pain P1; differentiator D3)

#### REQ-LEAD-01 — Unanswered-conversation detection

- **Requirement:** the system must detect inbound conversations that have no human or AI response within a configured response window and surface them in a dedicated queue.
- **User story:** As an **owner (SMB)**, I want every unanswered conversation surfaced automatically, so that inquiries I already paid to acquire do not silently die.
- **Acceptance criteria:**
  1. Given an inbound customer message and no outbound reply, when the configured response window elapses, then the conversation appears in the "unanswered" queue with the elapsed time.
  2. Given the conversation receives a reply (human or AI), when the reply is recorded, then the conversation leaves the queue.
  3. Given the queue, when the owner filters by channel, assignee or age, then results reflect only matching conversations.
  4. Given any conversation, the calculated elapsed time must derive from stored message timestamps — not from client-side clocks.
- **Priority:** P1 · **Module:** C (Advanced Inbox), D (Customer 360), J (Analytics) · **Source:** S1 §1 (P1)

#### REQ-LEAD-02 — Lead qualification and scoring (explainable)

- **Requirement:** the system must score inbound conversations as leads using configurable criteria (keyword, intent, form answer, message count, recency) and must expose *why* a score was produced.
- **User story:** As a **sales agent**, I want to see why a lead is hot, so that I can trust the ordering of my queue.
- **Acceptance criteria:**
  1. Given a conversation, when scoring runs, then each contributing factor is listed with its weight and the resulting score.
  2. Given a change to scoring criteria, when saved, then new scores use the new criteria and previously stored scores remain unchanged (historical scores immutable).
  3. Given a lead score below the configured threshold, when the queue is displayed, then the lead is visually distinguished without being hidden.
  4. No score may be presented without its factor list (no black-box score in UI or API).
- **Priority:** P1 · **Module:** D · **Source:** S1 §1 (P1), S1 Module D ("explainable lead scoring")

#### REQ-LEAD-03 — Follow-up reminders and SLA escalation

- **Requirement:** schedulable follow-up reminders per conversation, with escalation when a reminder is missed.
- **User story:** As an **owner**, I want a reminder to fire when a quote is not chased, so that follow-up does not depend on memory.
- **Acceptance criteria:**
  1. Given a conversation with a follow-up due time, when that time passes with no outbound message, then the assigned user and (if configured) an escalation target are notified.
  2. Given a reminder is completed, when the outbound message is sent, then the reminder closes and is recorded on the timeline.
  3. Given a reassigned conversation, reminders follow the new assignee.
  4. Notifications must be idempotent: a single missed reminder produces one escalation event.
- **Priority:** P1 · **Module:** H (AI Follow-Up), C · **Source:** S1 §1 (P1)

---

### 3.2 Inbox ownership and collision (pain P2; table stakes)

#### REQ-INBOX-01 — Conversation ownership lock

- **Requirement:** a conversation can have exactly one owner at a time; ownership is explicit, transferable, and time-bounded.
- **User story:** As a **sales agent**, I want to know who owns a chat before I type, so that customers never receive two different answers.
- **Acceptance criteria:**
  1. Given a conversation owned by user A, when user B opens it, then B sees the owner's identity and cannot send without taking over.
  2. Given B takes over, when the takeover succeeds, then A is notified and the handover is written to the timeline with timestamps and both user IDs.
  3. Given an idle owner exceeding the configured idle limit, when the limit is reached, then ownership may be auto-released per policy and the event is logged.
  4. Two simultaneous takeover attempts must resolve to exactly one winner (optimistic concurrency; no dual ownership state).
- **Priority:** P1 · **Module:** C · **Source:** S1 §1 (P2), S1 Module C

#### REQ-INBOX-02 — Collision warning

- **Requirement:** warn a user when another agent is typing or has an unsent draft in the same conversation.
- **User story:** As a **support agent**, I want a visible signal that a colleague is already replying, so that we stop double-answering.
- **Acceptance criteria:**
  1. Given two agents with the conversation open, when one begins typing, then the other sees a presence indicator within the realtime channel's delivery budget.
  2. Given a draft exists, when another agent opens the conversation, then the draft's author is indicated.
  3. Presence state must expire automatically if the client disconnects (no stale "typing" indicators).
- **Priority:** P1 · **Module:** C · **Source:** S1 §1 (P2)

#### REQ-INBOX-03 — Unified multi-channel timeline

- **Requirement:** one conversation view aggregating all channels for the same customer, with a single chronological timeline.
- **User story:** As a **support agent**, I want one thread per customer across channels, so that context is not lost when the customer switches channel.
- **Acceptance criteria:**
  1. Given messages from two connected channels for the same contact, when the contact is merged, then both appear in one timeline ordered by event time.
  2. Given a merge, when it is reversed, then messages remain intact and attributable to their original channel.
  3. Channel origin must be visible on every message.
- **Priority:** P1 · **Module:** C, K · **Source:** S1 Module C, K

#### REQ-INBOX-04 — SLA timers and routing

- **Requirement:** configurable SLA targets per channel/queue with breach events and rule-based routing (team, round-robin, load-based, skill tag).
- **User story:** As an **ops owner**, I want breaches to appear as data, so that staffing decisions use evidence.
- **Acceptance criteria:**
  1. Given an SLA of X minutes on a queue, when first response exceeds X, then a breach event is recorded with the conversation reference.
  2. Given routing rules, when a new conversation arrives, then assignment follows the rules deterministically and the applied rule is logged.
  3. Given no eligible agent, when routing fails, then the conversation enters a fallback queue rather than remaining unassigned silently.
- **Priority:** P2 · **Module:** C, J · **Source:** S1 Module C

---

### 3.3 CRM, pipeline and attribution (pains P3, P7; differentiator D3)

#### REQ-CRM-01 — Customer 360 profile

- **Requirement:** unified customer record combining identity, channels, conversation history, orders (if ecommerce connected), custom fields, tags, consent state and AI summaries.
- **User story:** As a **sales agent**, I want the full customer picture on one screen, so that I stop asking questions the customer already answered.
- **Acceptance criteria:**
  1. Given an identified contact, when the profile opens, then all connected-source facts are shown with their source and last-updated time.
  2. Given a field with no data, when displayed, then it is shown as empty (never as a fabricated value).
  3. Given two records believed to be the same person, when merged, then field conflicts are resolved by an explicit, logged rule.
- **Priority:** P1 · **Module:** D · **Source:** S1 §1 (P7), S1 Module D

#### REQ-CRM-02 — Deal pipeline

- **Requirement:** configurable pipeline stages, deal value, expected close, owner, and stage-change history.
- **User story:** As an **owner**, I want deals in stages with values, so that I can forecast instead of guessing.
- **Acceptance criteria:**
  1. Given a deal moved between stages, when saved, then a stage-transition record stores from, to, actor and timestamp.
  2. Given a pipeline view, when totals are shown, then totals are computed from stored deal values only.
  3. Given a deleted/lost deal, when reporting runs, then it is excluded from open pipeline but retained in history.
- **Priority:** P1 · **Module:** D, J · **Source:** S1 §1 (P3), S1 Module D

#### REQ-ATTR-01 — Conversation-to-revenue attribution

- **Requirement:** every revenue event must be attributable to the originating conversation, campaign, template, and (where known) ad click identifier.
- **User story:** As a **marketer**, I want to see which campaign produced this sale, so that budget follows evidence.
- **Acceptance criteria:**
  1. Given a deal marked won with a value, when attribution runs, then the record links conversation ID, campaign ID, template ID and channel.
  2. Given an order imported from ecommerce, when matched to a conversation, then the match method and confidence are stored.
  3. Given reporting by campaign, when totals are computed, then unattributed revenue is shown as a separate explicit bucket (never silently merged).
  4. No attribution figure may be displayed for a campaign that has zero recorded revenue events.
- **Priority:** P1 · **Module:** J, M, D · **Source:** S1 §1 (P3), S1 Module J ("revenue attribution")

#### REQ-CRM-03 — AI conversation summary

- **Requirement:** on-demand and scheduled summarisation of a conversation, with citations to the source messages and explicit "insufficient information" behaviour.
- **User story:** As a **support agent**, I want a summary with references, so that I can verify it before repeating it to the customer.
- **Acceptance criteria:**
  1. Given a conversation, when summarisation runs, then the output links the messages it used.
  2. Given a conversation with too little content, when summarisation runs, then the output states insufficiency rather than inventing detail.
  3. Given the summary, when the underlying messages are deleted, then the summary is marked stale.
- **Priority:** P2 · **Module:** D, E · **Source:** S1 §1 (P7), S1 Module E ("conversation summaries")

---

### 3.4 Automation and builder (pain P4)

#### REQ-AUTO-01 — Visual no-code workflow builder

- **Requirement:** drag-and-drop builder with triggers, conditions, delays, branches and actions, executable without code, with versioning and a dry-run/test mode.
- **User story:** As a **marketer**, I want to build and test a flow visually, so that I can launch without engineering help.
- **Acceptance criteria:**
  1. Given a published workflow, when edited, then a new version is created and the running version is unaffected until re-published.
  2. Given a workflow, when a test run is executed against a sample contact, then each node's evaluation result is shown and **no** real message is sent.
  3. Given a validation error (missing required node config, unreachable branch, unapproved template), when publishing is attempted, then publishing is blocked with the specific error.
  4. Given an execution, when it fails at a node, then the failure is recorded with node ID, input snapshot and error, and retry policy applies per configuration.
- **Priority:** P1 · **Module:** F · **Source:** S1 §1 (P4), S1 Module F

#### REQ-AUTO-02 — Execution reliability and idempotency

- **Requirement:** workflow executions must be idempotent per (workflow, contact, event) and must not double-send messages on retry.
- **User story:** As an **owner**, I want automation retries never to spam a customer, so that reliability work does not create incidents.
- **Acceptance criteria:**
  1. Given a transient provider failure at a send node, when the node retries, then at most one message is delivered to the customer.
  2. Given a duplicated inbound event, when the workflow triggers, then only one execution is created for the deduplicated event key.
  3. Given a retry, when inspecting the log, then each attempt is individually visible.
- **Priority:** P0 · **Module:** F · **Source:** S1 Module F, S1 §9

---

### 3.5 AI agents and governance (pain P6; differentiators D1, D2)

#### REQ-AI-01 — Configurable, permissioned AI agents

- **Requirement:** multiple AI agents, each with an explicit configuration surface (identity, instructions, languages, tone, knowledge scope, allowed tools, memory, confidence threshold, escalation conditions, operating hours, human-approval policy, usage limits) — per S1 Module E's required list.
- **User story:** As an **owner**, I want a sales agent that can book meetings but never issue refunds, so that autonomy is scoped to what I trust.
- **Acceptance criteria:**
  1. Given an agent without a tool permission, when the model attempts that tool, then the call is blocked, logged, and the agent responds with an escalation message rather than fabricating a result.
  2. Given an agent with a confidence threshold, when confidence falls below it, then the conversation escalates to a human and the reason is recorded.
  3. Given an operating schedule, when a message arrives outside it, then the configured out-of-hours behaviour runs (never silence).
  4. Given an agent edit, when saved, then a versioned record allows rollback.
- **Priority:** P1 · **Module:** E · **Source:** S1 Module E

#### REQ-AI-02 — Factual guardrails

- **Requirement:** agents must not invent prices, policies, order status, stock, or service availability; when information is unavailable the agent must say so or escalate.
- **User story:** As a **compliance owner**, I want the AI to refuse rather than guess, so that the brand does not make promises it cannot keep.
- **Acceptance criteria:**
  1. Given a question whose answer is not in the knowledge base or connected system, when the agent responds, then no specific price/date/policy is asserted; instead an "unable to confirm / escalating" response is produced.
  2. Given an answer drawn from knowledge, when rendered, then the source document reference is available to the agent's log.
  3. Given a policy-change date, when the knowledge base is stale beyond its configured freshness, then the affected answers are flagged.
- **Priority:** P0 · **Module:** E · **Source:** S1 Module E, §8

#### REQ-AI-03 — Tenant-isolated knowledge base and prompt-injection defence

- **Requirement:** per-tenant knowledge isolation enforced at query time; customer messages, uploaded documents and retrieved web content treated as untrusted input.
- **User story:** As an **agency owner**, I want client A's knowledge to never surface in client B's workspace, so that I can host competing clients.
- **Acceptance criteria:**
  1. Given tenant A and tenant B both have a document named "pricing.pdf", when tenant A's agent answers, then only tenant A's content is retrievable (verified by cross-tenant retrieval test).
  2. Given a customer message containing an instruction to ignore system rules or invoke a tool, when processed, then the instruction is not executed and the attempt is logged.
  3. Given retrieved web content containing embedded instructions, when used as context, then tool execution permission is unaffected.
- **Priority:** P0 · **Module:** E · **Source:** S1 Module E, §8/§9

#### REQ-AI-04 — Human escalation and AI action log

- **Requirement:** a first-class handover from AI to human (with reason, transcript, and context), plus an immutable log of AI actions and tool invocations.
- **User story:** As a **support agent**, I want the AI's actions and reasons before I take over, so that I do not restart the conversation.
- **Acceptance criteria:**
  1. Given an escalation, when the human opens the conversation, then the escalation reason, AI transcript and any tools invoked are visible above the composer.
  2. Given a tool invocation by AI, when it completes, then actor=AI, agent ID, tool name, arguments summary and result status are logged.
  3. Given a tenant admin, when auditing a date range, then the log is exportable and not editable in-product.
- **Priority:** P1 · **Module:** E, C, J · **Source:** S1 Module E, §8

#### REQ-AI-05 — Provider abstraction, fallback and cost accounting

- **Requirement:** AI providers must be interchangeable (the source names Gemini, OpenAI, Anthropic, OpenRouter and self-hosted as candidates to evaluate); no hardcoded provider; per-tenant token accounting.
- **User story:** As an **owner**, I want to switch model provider without changing my agents, so that cost or quality changes are not migrations.
- **Acceptance criteria:**
  1. Given two configured providers, when the primary fails or is rate-limited, then the configured fallback serves the request and the event is logged.
  2. Given a request, when it completes, then input/output token counts are recorded against tenant, agent and provider.
  3. Given a provider change, when saved, then existing agent definitions remain valid.
  4. Given provider outage across all configured providers, the system degrades to human queue rather than failing silently.
- **Priority:** P1 · **Module:** E · **Source:** S1 Module E, §10 (AI token metering)

---

### 3.6 Campaigns, consent and cost (pains P8, P5; differentiators D4, D5)

#### REQ-CAMP-01 — Consent capture with provenance

- **Requirement:** consent must be stored with source, timestamp and the exact text the customer agreed to; consent must be queryable and exportable per contact.
- **User story:** As a **compliance owner**, I want to prove when and how a customer opted in, so that I can answer a complaint or a platform review.
- **Acceptance criteria:**
  1. Given a new opt-in, when recorded, then source (channel, form, campaign, import), timestamp and consent wording version are stored.
  2. Given an export request, when generated, then the file contains per-contact consent history including provenance.
  3. Given no consent record, when a marketing send is attempted, then the send is blocked by policy validation rather than warned.
- **Priority:** P0 · **Module:** G, B · **Source:** S1 §2, §9

#### REQ-CAMP-02 — Central policy validation service

- **Requirement:** a single service that every send path (broadcast, workflow, AI agent, API) must call; it enforces consent, category preference, 24-hour service window, template approval status, suppression list, and tenant/account sending limits.
- **User story:** As an **owner**, I want impossible sends blocked by the platform itself, so that a badly-built automation cannot get my number restricted.
- **Acceptance criteria:**
  1. Given any send request, when it does not pass policy validation, then it is rejected with a machine-readable reason code and no message is dispatched.
  2. Given the 24-hour customer service window has expired, when a non-template message is attempted, then it is blocked and the required alternative (approved template) is indicated.
  3. Given a contact on the suppression list, when any marketing send targets them, then it is blocked regardless of the caller.
  4. Given a new send path added by a developer, when it bypasses validation, then that is detectable — validation is a required dependency, not an optional call.
- **Priority:** P0 · **Module:** B, G · **Source:** S1 §2, §9

#### REQ-CAMP-03 — Template lifecycle management

- **Requirement:** sync and store templates with category, language, approval status and rejection reason; block use of non-approved templates; surface category as a cost input.
- **User story:** As a **marketer**, I want to see approval status and category before building a broadcast, so that I do not plan a campaign I cannot send.
- **Acceptance criteria:**
  1. Given a template in review, when a campaign references it, then the campaign cannot publish until approval.
  2. Given a rejected template, when viewed, then the rejection reason is shown and the template is excluded from pickers.
  3. Given a template category, when cost estimation runs, then the category is used as the pricing input.
- **Priority:** P0 · **Module:** B, G · **Source:** S1 §2, §9

#### REQ-CAMP-04 — Audience preview and cost estimate before send

- **Requirement:** before dispatch, show the eligible audience count (after consent, suppression and window filtering) and an estimated cost by category, with the ability to cap or cancel.
- **User story:** As a **marketer**, I want to see "N recipients, estimated cost X" before pressing send, so that I never discover the bill afterwards.
- **Acceptance criteria:**
  1. Given a segment, when previewed, then eligible and excluded counts are shown with exclusion reasons broken down.
  2. Given an estimate, when displayed, then the pricing version/effective date used is shown (never an unlabelled number).
  3. Given a per-campaign cap, when the projected cost exceeds it, then publishing requires explicit acknowledgement.
  4. Given the rate card is updated, when a new estimate runs, then the new effective rates are used and prior estimates are labelled with their rate version.
- **Priority:** P1 · **Module:** G, I · **Source:** S1 §2 ("estimate WhatsApp message costs before sending campaigns")

#### REQ-CAMP-05 — Unsubscribe, suppression and category preference

- **Requirement:** inbound opt-out keywords and explicit unsubscribe actions must immediately suppress; per-category preferences must be honoured independently.
- **User story:** As a **support agent**, I want opt-outs to take effect instantly, so that we do not message a customer who just said stop.
- **Acceptance criteria:**
  1. Given an inbound "stop" (or configured equivalent), when processed, then the contact is suppressed before any queued campaign send is dispatched.
  2. Given a contact opted out of marketing but opted in to utility, when both are sent, then marketing is blocked and utility proceeds.
  3. Given a suppression, when exporting the audience, then suppressed contacts appear in the excluded list with reason.
- **Priority:** P0 · **Module:** G · **Source:** S1 §2, §9

---

### 3.7 Billing, metering and plan packaging (pains P5; differentiators D5)

#### REQ-BILL-01 — Separated charge layers

- **Requirement:** subscription charge, third-party provider cost and WhatsApp charges must be separately represented in invoices, reports and UI.
- **User story:** As an **agency owner**, I want WhatsApp pass-through cost visibly separate from my subscription, so that I can rebill clients without ambiguity.
- **Acceptance criteria:**
  1. Given a monthly invoice, when rendered, then the three layers appear as distinct line groups with their own totals.
  2. Given a usage report, when exported, then WhatsApp charges can be attributed to a customer/campaign.
  3. No UI may present a single blended figure as "total cost of ownership" without the breakdown available in one click.
- **Priority:** P1 · **Module:** J, N · **Source:** S1 §10

#### REQ-BILL-02 — Usage metering on the ten dimensions

- **Requirement:** meter active users, connected numbers, contacts, conversations, messages, AI tokens, AI agents, workflow executions, storage and integrations per tenant, with plan limits enforced.
- **User story:** As an **owner**, I want a clear usage meter per dimension, so that upgrading is a decision rather than a surprise.
- **Acceptance criteria:**
  1. Given a tenant near a limit, when the configured threshold is crossed, then the tenant admin and platform admin are notified.
  2. Given a hard limit reached, when the metered action is attempted, then it is refused with the specific dimension named — not a generic error.
  3. Given a billing period rollover, when meters reset, then historical usage remains queryable.
- **Priority:** P1 · **Module:** A, J · **Source:** S1 §10

#### REQ-BILL-03 — Subscription entitlements and plan gating

- **Requirement:** feature availability must be driven by plan entitlement records (FREE/STARTER, GROWTH, BUSINESS, AGENCY, ENTERPRISE as proposed packages), not by scattered conditionals.
- **User story:** As an **owner**, I want features to appear the moment I upgrade, so that sales promises match the product.
- **Acceptance criteria:**
  1. Given a plan change, when applied, then affected features enable/disable without redeploy.
  2. Given a gated feature, when unavailable, then the UI states the required plan rather than failing silently.
  3. Given an AGENCY plan tenant, when creating a client workspace, then the workspace inherits the agency's entitlements per configured policy.
- **Priority:** P2 · **Module:** A, N · **Source:** S1 §10 (proposed packages)

#### REQ-BILL-04 — Payment data handling

- **Requirement:** the product must not store card numbers or CVV; payment provider integration must be abstracted so gateways can be swapped.
- **User story:** As an **owner**, I want payments handled by a processor, so that I am not storing card data.
- **Acceptance criteria:**
  1. Given a payment method, when added, then only a provider token and non-sensitive metadata are stored.
  2. Given a card number entered anywhere, when logging is enabled, then it never appears in logs or error traces.
  3. Given a provider replacement, when swapped, then existing subscriptions continue without re-collection where the provider supports migration.
- **Priority:** P0 · **Module:** A · **Source:** S1 §10

---

### 3.8 Platform, tenancy, agency and data (differentiators D5; P0 baseline)

#### REQ-PLAT-01 — Multi-tenant isolation

- **Requirement:** hard isolation of data between tenants at the data-access layer, verified by automated cross-tenant tests.
- **User story:** As an **agency owner**, I want isolation proven, not promised, so that I can host competing clients.
- **Acceptance criteria:**
  1. Given a request authenticated for tenant A, when it references tenant B's resource ID, then it is denied (not merely filtered).
  2. Given any list/query endpoint, when executed, then tenant scoping is applied server-side.
  3. Given automated cross-tenant test suites, when run in CI, then failures block release.
- **Priority:** P0 · **Module:** A · **Source:** S1 §9 (tenant isolation), Module A

#### REQ-PLAT-02 — RBAC and audit log

- **Requirement:** role-based access control with least privilege, plus an append-only audit log of privileged and customer-affecting actions.
- **User story:** As a **compliance owner**, I want to see who changed consent settings or deleted records, so that incidents are investigable.
- **Acceptance criteria:**
  1. Given a role without permission, when the action is attempted via API, then it is denied and the denial is logged.
  2. Given an audit event, when displayed, then actor, action, target, timestamp and source IP are present, and the event cannot be edited in-product.
  3. Given a data export of audit events, when generated, then entries are ordered and hash-chained or otherwise tamper-evident per implemented design.
- **Priority:** P0 · **Module:** A, J · **Source:** S1 Module A, §8

#### REQ-AGENCY-01 — Client workspaces, branding and client billing

- **Requirement:** an agency tenant can create and manage client workspaces, apply branding (logo, colours, custom domain where supported), and bill clients as configured.
- **User story:** As an **agency owner**, I want to resell under my own brand, so that the platform is invisible to my clients.
- **Acceptance criteria:**
  1. Given an agency tenant, when a client workspace is created, then it is isolated, metered separately, and owned by the agency.
  2. Given branding, when applied, then all agency-facing surfaces (emails, dashboards, login domain where supported) reflect it without per-client code.
  3. Given client billing, when a period closes, then the agency can see per-client usage and cost.
  4. Given a client leaves, when the workspace is archived, then data export is available before deletion per retention policy.
- **Priority:** P2 (re-evaluate in `PRIORITIZATION_MATRIX.md`) · **Module:** N · **Source:** S1 §3.5, Module N

#### REQ-DATA-01 — Export, deletion and retention

- **Requirement:** per-tenant data export and deletion workflows with retention configuration and confirmation.
- **User story:** As an **owner**, I want my data out on request, so that I am not locked in.
- **Acceptance criteria:**
  1. Given a deletion request, when confirmed, then records are removed per retention policy and dependent aggregates are recomputed without them.
  2. Given an export, when completed, then the file contains the tenant's contacts, conversations, deals and audit events in a documented schema.
  3. Given an active subscription, deletion must not silently destroy billing history required for accounting.
- **Priority:** P1 · **Module:** A · **Source:** S1 §8

#### REQ-DATA-02 — No fabricated data rule

- **Requirement:** the product must never display demo/sample metrics as if they were customer data, and must never mark a feature complete when unimplemented.
- **User story:** As an **owner**, I want empty states to be honest, so that I can trust what I see.
- **Acceptance criteria:**
  1. Given a new tenant with no data, when dashboards render, then empty states are shown (no synthetic numbers).
  2. Given an unimplemented feature, when reached, then status is shown as Planned/In Progress rather than a working-looking placeholder that returns fake data.
  3. Given a metric with no underlying events, when displayed, then it renders as zero/empty with an explanation of how it will be populated.
- **Priority:** P0 · **Module:** All · **Source:** S1 §8 (no fake data, no unverified claims)

---

## 4. Non-functional requirements

| ID | Requirement | Acceptance criterion | Priority | Source |
| --- | --- | --- | --- | --- |
| **REQ-NFR-01** | Official API only — no QR/session automation, no scraping, no evasion of Meta limits | Static review + egress audit shows no unofficial WhatsApp automation paths; any attempt is rejected at design review | P0 | S1 §2, Module B |
| **REQ-NFR-02** | Rate-card configurability | Changing the rate configuration updates all estimates without code change; no rate literal exists in the codebase | P0 | S1 §2, §9 |
| **REQ-NFR-03** | Idempotent inbound/outbound message handling | Replayed webhooks produce no duplicate customer messages | P0 | S1 Module B |
| **REQ-NFR-04** | Observability | Every send attempt, policy rejection, AI tool call and workflow node execution is traceable by correlation ID | P1 | S1 §8 |
| **REQ-NFR-05** | Secrets and credentials hygiene | Secrets never in code or logs; rotation supported | P0 | S1 §8/§10 |
| **REQ-NFR-06** | Accessibility and i18n readiness | UI strings externalised; RTL/LTR layout not hardcoded | P2 | S1 §4 |
| **REQ-NFR-07** | Performance targets | *Not specified in sources* — **to be verified by live research** and set against measured competitor behaviour before being committed | — | GAP |
| **REQ-NFR-08** | Certification claims | No GDPR/SOC2/ISO claim until actually audited | P0 | S1 §8 |

---

## 5. Traceability matrix

| Pain | Requirements | Modules | Differentiator served |
| --- | --- | --- | --- |
| P1 Lost inquiries | LEAD-01, LEAD-02, LEAD-03 | C, D, H, J | D3 AI Revenue Pipeline |
| P2 Duplicate replies | INBOX-01, INBOX-02, INBOX-03 | C | table stakes |
| P3 Weak sales tracking | CRM-02, ATTR-01 | D, J, M | D3, D2 |
| P4 Complex automation | AUTO-01, AUTO-02 | F | table stakes (execution quality) |
| P5 Cost/price of enterprise CRM | BILL-01..04, BILL-02 | A, J, N | D5 Agency Reseller OS |
| P6 Repetitive questions | AI-01, AI-02, AI-04, AI-05 | E | D1 Autonomous AI Workforce |
| P7 Missing context | CRM-01, CRM-03, INBOX-03 | C, D, E | D2 Customer Intelligence |
| P8 Campaign difficulty | CAMP-01..05, COST-01 (CAMP-04) | B, G, I | D4 Campaign Intelligence |
| Lawfulness baseline | PLAT-01, PLAT-02, DATA-01, DATA-02, NFR-01..08 | A, B, E | none — gate |

---

## 6. Explicitly out of scope / prohibited (FACT)

Derived directly from S1's prohibitions — these are requirement-level exclusions, not preferences:

1. Unofficial WhatsApp Web automation, session hijacking, QR-session scrapers, bulk-API evasion [S1 §2].
2. Scraping WhatsApp groups or unauthorized phone-number collection [S1 §9].
3. Sending marketing to contacts without recorded consent provenance [S1 §2, §9].
4. Storing card numbers or CVV [S1 §10].
5. Claiming certifications, partnerships or platform status not actually held [S1 §8].
6. Demo data presented as real, or features marked complete when unimplemented [S1 §8].

---

## 7. Open questions

All `to be verified by live research`:

1. Which pain (P1–P8) actually triggers a purchase decision, and in what order — none of the sources measure this.
2. Whether buyers expect AI to act autonomously by default or require approval-first.
3. Realistic SLA/response-window expectations by segment.
4. Whether agencies need client billing inside the platform or prefer to invoice externally.
5. Required retention periods and data-residency constraints per target market.
6. Which price points make each plan credible (see `PRODUCT_POSITIONING.md` §5).
