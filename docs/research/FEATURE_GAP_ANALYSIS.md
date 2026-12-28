# FEATURE_GAP_ANALYSIS — Planned NexoraFlow Modules (A–O) vs Market Coverage

**Status:** Phase 0 research deliverable
**Compilation date:** 2026-12-01
**Sources:** `Research.txt` (S1), `Pormpt.txt` §1–4 (S2), `SOURCE_CODE_AUDIT.md` (S3, project artifact)
**Companion documents:** `COMPETITOR_ANALYSIS.md`, `CUSTOMER_REQUIREMENTS.md`, `PRIORITIZATION_MATRIX.md`

---

## 0. Method and honesty constraints

### 0.1 The core problem this document must not hide

A conventional feature-gap matrix needs two inputs: (a) a precise planned feature list, and (b) precise competitor feature lists. This project has (a) in detail and (b) **almost entirely missing** — the source files contain one sentence per competitor for five products and nothing at all for three others (see `COMPETITOR_ANALYSIS.md` Appendix).

Therefore every verdict below carries an explicit **confidence tier**, and no verdict is presented as a measured fact.

### 0.2 Verdict vocabulary

| Verdict | Definition | Evidence required to hold it |
| --- | --- | --- |
| **PARITY** | Competitors are sourced as having an equivalent capability, so the module is an obligation rather than an advantage | A source sentence naming the capability for at least one competitor |
| **DIFFERENTIATOR (hypothesis)** | No sourced competitor statement covers this capability, *and* the capability is tied to a sourced pain or differentiator | Absence of source coverage + explicit validation task |
| **GAP** | A capability the market expects that the planned module set does not yet cover | Sourced expectation (policy, pain, or competitor statement) not answered by A–O |
| **UNVERIFIED** | Cannot be classified either way from the sources | Research task logged in §9 |

### 0.3 Confidence tiers

| Tier | Meaning |
| --- | --- |
| **C1** | Directly supported by a source sentence |
| **C2** | Supported by absence of coverage across all nine competitors plus a sourced pain linkage — still a hypothesis |
| **C3** | Judgement based on general category knowledge in the sources (e.g. "competitors already have inboxes, automation, AI and campaigns" [S1 §1]) |

**Rule:** nothing below is C1 unless a competitor sentence exists. Most differentiator claims are C2. That is the honest state of evidence at Phase 0.

---

## 1. The planned module set (A–O) — sourced scope

**FACT [S1 §4 Modules A–O]:** the target architecture is defined as fifteen modules. Scope summaries below are condensed from the source; they are not exhaustive quotations.

| # | Module | Source-stated scope (summary) | User-facing outcome it enables |
| --- | --- | --- | --- |
| **A** | Multi-tenant SaaS core | Tenants, workspaces, users, roles/permissions, subscription state, usage metering, audit logging | Sell the product as a hosted SaaS with isolation |
| **B** | Official WhatsApp Business Platform integration | Cloud API onboarding (Embedded Signup), number registration, template sync, messaging, webhooks, quality signals; official API only | Legitimate, restriction-resistant messaging |
| **C** | Advanced shared inbox | Conversation ownership, collision prevention, assignment/routing, SLA timers, unified multi-channel timeline, internal notes, tags, priority | Teams stop double-answering and losing chats |
| **D** | Customer 360 CRM | Unified customer record, timeline, custom fields, tags, deals/pipeline, explainable lead scoring, AI summaries | Context that survives handovers; revenue visible per customer |
| **E** | AI Agent Studio | 12 agent types, per-agent configuration (instructions, knowledge, tools, permissions, memory, confidence threshold, escalation, hours, approval policy, usage limits), provider abstraction, RAG, guardrails, AI action logging | Autonomous but governed AI workforce |
| **F** | Visual workflow/automation builder | No-code drag-and-drop triggers, conditions, delays, branches, actions; versioning; test mode; execution logs and retries | Automation without engineering |
| **G** | Campaign & broadcast engine | Consent-aware audiences, template-based sending, scheduling, audience preview, per-category cost estimate, suppression, category preferences | Campaigns that are compliant and costed |
| **H** | AI follow-up engine | Automated, personalised follow-up sequences triggered by conversation state; reminder logic | Recover leads that would otherwise die |
| **I** | Booking & appointments | Availability, booking, reminders, rescheduling, calendar integration | Service businesses convert conversations into slots |
| **J** | Analytics & BI | Conversation, agent, campaign, AI and revenue analytics; attribution; usage and margin reporting; exports | Decisions from data, including cost and revenue per campaign |
| **K** | Omnichannel expansion | Additional channels beyond WhatsApp, with honest capability parity per channel | Meet buyers where they are, without false claims |
| **L** | Ecommerce automation | Catalogue/orders/abandoned-cart style flows, order status answers, store integrations | Revenue events feed attribution and AI answers |
| **M** | Integrations & open API | Public API, webhooks, third-party integrations, event subscriptions | Fit into existing stacks; enable agency tooling |
| **N** | White-label & agency reseller OS | Client workspaces, branded surfaces, custom domains where supported, client billing, reseller margins | Resell under the agency's own brand |
| **O** | Link generation & lead capture | Trackable links, QR/link-to-chat, landing capture, click tracking, source attribution | Measure which acquisition produced the conversation |

---

## 2. Master matrix — source-visible coverage per competitor

Cell vocabulary: **Named** = the capability is stated in a source sentence; **—** = `unverified` (no source information). No cell may be read as "competitor lacks this".

| Module | WaDesk v1.9 | WATI | respond.io | SleekFlow | Interakt | AiSensy | Gallabox | Zoko | Kommo |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **A** Multi-tenant SaaS core | Named ("SaaS Ready") | — | — | — | — | — | — | — | — |
| **B** Official WhatsApp platform | Named (WhatsApp Business Platform, self-hosted) | Named (WhatsApp) | Named (omnichannel incl. WhatsApp) | Named (whatsapp implied by category) | Named (WhatsApp commerce) | Named (WhatsApp campaigns) | — | — | — |
| **C** Advanced inbox | Named (Team Inbox, Customer Support Desk) | Named ("strong shared inbox", team management) | Named (team inbox) | — | — | — | — | — | — |
| **D** Customer 360 CRM | Named ("AI-Powered WhatsApp CRM", Contacts & Groups, Lead Generation & Qualification) | — | — | — | Named (lead management as the *gap*) | Named (pipeline as the *gap*) | — | — | — |
| **E** AI Agent Studio | Named (AI Agents, AI Agent Analytics) | Named (AI sales workflows as the *gap*) | Named (AI agents) | Named (AI workflow customization as the *gap*) | Named (AI agent flexibility as the *gap*) | Named (chatbots; autonomous agents as the *gap*) | — | — | — |
| **F** Visual automation builder | Named (Chatbot Builder, Flow Builder, Auto Reply) | Named (automation) | Named (workflow automation) | Named (omnichannel workflows) | Named (process customization as the *gap*) | Named (automation) | — | — | — |
| **G** Campaign engine | Named (Bulk Messenger, Broadcasts, Campaign Management, Scheduled Messages) | Named (marketing campaigns) | — | — | Named (notifications) | Named (marketing campaigns) | — | — | — |
| **H** AI follow-up | — (features list has "Lead Generation and Qualification" but not follow-up automation) | — | — | — | Named (lead management as the *gap*) | — | — | — | — |
| **I** Booking & appointments | Named (Booking and Appointment Reminders) | — | — | — | — | — | — | — | — |
| **J** Analytics & BI | Named (AI Agent Analytics, Ad Tracking) | Named (business-wide analytics as the *gap*) | — | — | — | — | — | — | — |
| **K** Omnichannel | — (WhatsApp-centric) | Named (third-party article about "teams that need more channels") | Named (omnichannel) | Named (omnichannel) | — | — | — | — | — |
| **L** Ecommerce automation | — | — | — | Named (social commerce) | Named (WhatsApp commerce, ecommerce integrations) | — | — | — | — |
| **M** Integrations & open API | — | — | Named (CRM automation as the *gap*) | — | Named (ecommerce integrations) | — | — | — | — |
| **N** White-label / agency | Named (White-label) | — | — | Named (agency white-label as the *gap*) | — | — | — | — | — |
| **O** Link generation & lead capture | Named (Link Generator, Lead Generation) | — | — | — | — | — | — | — | — |

**FACT reading of the matrix:** the only product with source-visible coverage of a majority of modules is WaDesk (13 of 15 named). WATI shows 6, respond.io 6, Interakt 4, SleekFlow 4, AiSensy 3, and Gallabox/Zoko/Kommo show 0. This reflects **documentation thinness in the sources**, not market reality.

---

## 3. Verdict table

| Module | Verdict | Confidence | Basis | What would change the verdict |
| --- | --- | --- | --- | --- |
| **A** Multi-tenant core | **PARITY** (table stakes, non-negotiable) | C1 for existence (WaDesk "SaaS Ready"); C3 for market expectation | Buyers purchase multi-tenant SaaS by definition; the module is infrastructure, not value | Nothing — this is a gate, not a feature |
| **B** Official WhatsApp platform | **PARITY** | C1 (all six sourced products are WhatsApp-based) | Category-defining capability; source bans unofficial approaches [S1 §2] | Nothing — mandatory for lawfulness |
| **C** Advanced inbox | **PARITY** | C1 (WATI "strong shared inbox", respond.io "team inbox", WaDesk "Team Inbox") | Explicitly stated as an existing competitive standard [S1 §1] | Only if live research shows ownership/collision is genuinely rare |
| **D** Customer 360 CRM | **DIFFERENTIATOR (hypothesis)**, with a PARITY floor | C2 | Competitors' own sourced gap notes point at lead management and pipeline (Interakt, AiSensy); WaDesk names a CRM but its feature list is outcome-silent | Live check: does each competitor tie conversations to deals and show pipeline from the inbox? |
| **E** AI Agent Studio | **PARITY floor + DIFFERENTIATOR (permissions/explainability)** | C1 for existence (respond.io AI agents), C2 for the wedge | AI agents already ship in the category, so presence is not differentiation; per-agent tool permissions, approval policy, confidence thresholds and AI action logs are the hypothesised wedge [S1 Module E] | Live check of each competitor's agent configuration surface (COMPETITOR_ANALYSIS CB-05) |
| **F** Visual automation builder | **PARITY** | C1 (WATI automation, respond.io workflow automation, WaDesk Flow/ Chatbot Builder) | Standard; the sourced pain is "complicated automation" [P4], i.e. a **usability** differentiator, not a capability one | Usability benchmark: time-to-first-working-workflow |
| **G** Campaign engine | **PARITY floor + DIFFERENTIATOR (consent-and-cost)** | C1 for existence; C2 for the wedge | Broadcasting exists everywhere (WATI, AiSensy, WaDesk "Bulk Messenger"); consent provenance + pre-send cost estimate is the hypothesised wedge [S1 §2] | Verify whether any competitor shows estimated cost before send |
| **H** AI follow-up | **DIFFERENTIATOR (hypothesis)** | C2 | No sourced competitor statement mentions follow-up automation; tied to Pain P1 (lost inquiries) [S1 §1] | Live check for "auto follow-up"/"drip"/"sequence" features |
| **I** Booking & appointments | **PARITY (low strategic value)** | C1 (WaDesk "Booking and Appointment Reminders") | Already present in the incumbent; needed to serve booking/service segments [S2 §3.1] | Nothing |
| **J** Analytics & BI | **DIFFERENTIATOR (hypothesis) — revenue and cost analytics** | C2 | WATI's sourced gap is "business-wide analytics"; no competitor statement mentions attribution, margin or usage reporting [S1 §2, Module J] | Live check: revenue attribution and cost reporting per campaign |
| **K** Omnichannel | **GAP-turned-PARITY risk** — competitors are ahead | C1 (respond.io omnichannel, SleekFlow omnichannel, and a sourced article about WATI teams needing more channels) | The category is moving to multi-channel; a WhatsApp-only product competes on a shrinking axis | Decision needed in `PRIORITIZATION_MATRIX.md`: enter omni early or position deliberately WhatsApp-deep |
| **L** Ecommerce automation | **PARITY / GAP** | C1 (Interakt ecommerce integrations, SleekFlow social commerce) for competitors; GAP for a WhatsApp-only plan | Two competitors are explicitly ecommerce-oriented [S1] | Live check of order/cart flows per competitor |
| **M** Integrations & open API | **PARITY** | C3 (expected of any SaaS CRM; WaDesk lacks it in its sourced list, but that is an incumbent weakness not a market gap) | Source does not name any competitor's API, so treat as table stakes | Verify presence/shape of public APIs |
| **N** White-label / agency | **DIFFERENTIATOR (hypothesis) — depth, not existence** | C1 for existence (WaDesk "White-label"; SleekFlow gap note implies agency white-label matters), C2 for depth | The hypothesis is not "white-label" but *economic* agency OS: client billing, per-client metering, custom domains [S1 §3.5, Module N] | Verify depth of competitor white-label (CB-02) |
| **O** Link generation & lead capture | **PARITY** | C1 (WaDesk "Link Generator", "Ad Tracking") | Needed for attribution chain; the differentiator is what the link feeds (attribution), not the link itself | Nothing |

### 3.1 Verdict distribution (FACT count)

| Verdict | Count | Modules |
| --- | --- | --- |
| PARITY / table stakes | 8 | A, B, C, F, I, M, O, plus the parity floors of D/E/G |
| DIFFERENTIATOR (hypothesis) | 5 | D (CRM/outcome), E (agent governance), G (consent+cost), H (AI follow-up), J (revenue/cost analytics), N (agency economics) |
| GAP / competitive liability | 2 | K (omnichannel), L (ecommerce) |

**ANALYSIS:** only five modules carry differentiation potential, and **none of them is differentiated by feature presence** — each is differentiated by *depth on top of a capability competitors already advertise*. This is the single most important conclusion of this document: the product's advantage lives in the seam between modules (attribution crossing D×G×J, consent crossing G×B, agency economics crossing A×N), not inside any one module.

---

## 4. Module-level detail

### 4.1 A — Multi-tenant SaaS core
- **Verdict:** PARITY (gate). **Confidence:** C1/C3.
- **Planned scope (FACT, summary):** tenants, workspaces, users, roles, subscription state, usage metering, audit logging [S1 Module A].
- **Market position:** WaDesk advertises "SaaS Ready"; the rest are hosted SaaS by nature. Nothing to win here, everything to lose if isolation is weak.
- **Build implication:** isolation and audit are release gates (`REQ-PLAT-01`, `REQ-PLAT-02`), not features to market.

### 4.2 B — Official WhatsApp Business Platform
- **Verdict:** PARITY (gate). **Confidence:** C1.
- **Planned scope (FACT):** official Cloud API onboarding, number registration, template sync, messaging, webhooks, quality signals, central policy validation [S1 Module B, §2, §9].
- **Market position:** all sourced competitors operate on WhatsApp; the differentiator is not connectivity but *enforcement* (policy validation service) and *cost transparency* (rate configuration, estimates).
- **Risk:** the source bans unofficial approaches outright; any shortcut is a category-exit risk, not a speed advantage.

### 4.3 C — Advanced shared inbox
- **Verdict:** PARITY. **Confidence:** C1 (WATI "strong shared inbox"; respond.io "team inbox").
- **Note:** Pain P2 (duplicate replies) is real per source citations, yet inboxes are ubiquitous. **ANALYSIS:** the pain is therefore not "no inbox" but "inbox without enforced ownership/SLA". That makes ownership semantics a *depth* play, not a new capability — precisely the kind of claim that dies the moment a competitor screenshots its own collision-prevention feature. Do not build marketing on it.
- **Build implication:** ship competent (REQ-INBOX-01..04) in the core CRM/inbox phase; no differentiation budget.

### 4.4 D — Customer 360 CRM
- **Verdict:** DIFFERENTIATOR (hypothesis). **Confidence:** C2.
- **Basis:** Interakt's sourced gap is "lead management"; AiSensy's is "unified sales pipeline"; WaDesk names a CRM but its sourced feature list contains no pipeline, no stage transitions, no attribution, no explainable scoring.
- **What must be true for the claim to hold:** conversations must create and advance deals without manual re-entry; attribution must survive the whole funnel (link → conversation → deal → revenue).
- **Risk of overclaim:** every competitor likely has *some* lead fields. The defensible claim is about **enforced funnel continuity**, verifiable only against live teardowns (CB-09).

### 4.5 E — AI Agent Studio
- **Verdict:** PARITY floor + DIFFERENTIATOR (governance). **Confidence:** C1 + C2.
- **Basis:** respond.io is sourced as shipping AI agents; WaDesk ships "AI Agents" and "AI Agent Analytics"; Interakt's gap is agent *flexibility*. So agent presence is parity.
- **Wedge details (FACT, sourced requirements):** 12 agent types; per-agent tool permissions; human-approval policy; confidence threshold; escalation conditions; operating schedule; RAG with tenant isolation; prompt-injection defence; decision explanations; AI action logs; token metering.
- **ANALYSIS:** of these, only *provider abstraction*, *per-agent permissions with approval policy* and *explainability* are meaningfully hard to copy quickly — but "hard to copy" is a 1–2 quarter advantage, not a moat.

### 4.6 F — Visual automation builder
- **Verdict:** PARITY. **Confidence:** C1.
- **Basis:** WATI automation, respond.io workflow automation, SleekFlow omnichannel workflows, WaDesk Flow Builder / Chatbot Builder / Auto Reply.
- **The real sourced pain** is P4 "Complicated automation" — a usability claim. Usability must be *measured* (time-to-first-workflow, steps-to-publish, error recovery) before being marketed; no source data exists → `to be verified by live research`.

### 4.7 G — Campaign engine
- **Verdict:** PARITY floor + DIFFERENTIATOR (consent + cost). **Confidence:** C1 + C2.
- **Basis:** broadcasting is universal in the source set (WATI, AiSensy, WaDesk "Bulk Messenger/Broadcasts").
- **Wedge (FACT-sourced requirements):** consent with source/timestamp, category preferences, 24h service window enforcement, template approval gating, suppression, audience preview, pre-send cost estimate with rate version, per-campaign cap [S1 §2, §9].
- **ANALYSIS:** this is the most defensible module, because the wedge is *regulatory obligation* rather than product taste. A competitor can copy the UI in a sprint; it cannot copy a consent audit trail retroactively (its customers' historical consent data may simply not exist).

### 4.8 H — AI follow-up
- **Verdict:** DIFFERENTIATOR (hypothesis). **Confidence:** C2.
- **Basis:** no sourced competitor sentence mentions automated follow-up; Pain P1 (lost inquiries) is sourced with public complaint evidence (the "3k+ chats" and "losing orders" threads).
- **Risk:** follow-up automation is commonly present in CRM-adjacent tools; the honest claim is *AI-personalised follow-up with attribution*, not "follow-up exists only here".

### 4.9 I — Booking & appointments
- **Verdict:** PARITY (low strategic value). **Confidence:** C1.
- **Basis:** WaDesk already ships booking + reminders.
- **Implication:** necessary for booking/service segments, not a reason to buy. Keep it thin until segment demand is verified.

### 4.10 J — Analytics & BI
- **Verdict:** DIFFERENTIATOR (hypothesis) — the most valuable one. **Confidence:** C2.
- **Basis:** WATI's sourced gap is business-wide analytics; no competitor sentence mentions revenue attribution, cost per campaign, AI token cost, or margin reporting; yet these are explicit requirements [S1 §2, Module J, §10].
- **ANALYSIS note:** this module converts the other modules into a business argument. Without J, D/G/E/H sell as features; with J they sell as outcomes.

### 4.11 K — Omnichannel
- **Verdict:** GAP / competitive liability. **Confidence:** C1.
- **Basis:** respond.io and SleekFlow are sourced as omnichannel; a third-party article in S1's citation list is specifically about WATI teams needing more channels (2026-11-27).
- **Implication:** being WhatsApp-only is a deliberate position, not a neutral default. Either own "WhatsApp-deep, compliance-hardened" explicitly, or fund K earlier. The source also forbids fake parity per channel [S1 Module K], so claiming "omnichannel" before real support would be a direct rule violation.

### 4.12 L — Ecommerce automation
- **Verdict:** PARITY/GAP depending on segment focus. **Confidence:** C1 for competitor orientation; GAP for a WhatsApp-only plan.
- **Basis:** Interakt ("WhatsApp commerce… ecommerce integrations") and SleekFlow ("social commerce") occupy this ground; the source's segment list includes ecommerce, Shopify/WooCommerce businesses [S2 §3.1].
- **Implication:** without L, the ecommerce segment cannot be served credibly — and L is also the richest source of revenue events for attribution (J).

### 4.13 M — Integrations & open API
- **Verdict:** PARITY. **Confidence:** C3.
- **Basis:** no competitor API is described in the sources; APIs are table stakes for a SaaS CRM, and the source requires integrations and open API [S1 Module M].
- **Implication:** build a documented public API + webhooks early because agencies and attribution depend on it; do not market it as a differentiator.

### 4.14 N — White-label / agency reseller OS
- **Verdict:** DIFFERENTIATOR (hypothesis) — depth and economics. **Confidence:** C1 (existence) + C2 (depth).
- **Basis:** WaDesk ships "White-label"; SleekFlow's sourced gap is "agency-oriented white-label capabilities"; the source's differentiator D5 is an Agency Reseller OS with client workspaces, branded surfaces, custom domains and client billing [S1 §3.5, Module N].
- **ANALYSIS:** white-label as a *logo swap* is parity. White-label as *business infrastructure* (per-client metering, client invoicing, reseller margin reporting, isolated branding and domains) is rarer — but unverified across all nine competitors.
- **Sequencing tension:** agencies are attractive (they multiply distribution) yet need the deepest multi-tenant surface. Resolution belongs in `PRIORITIZATION_MATRIX.md` §7.

### 4.15 O — Link generation & lead capture
- **Verdict:** PARITY. **Confidence:** C1 (WaDesk "Link Generator", "Ad Tracking").
- **Basis:** link-to-chat and click tracking exist; what matters is that the click ID survives into the conversation record and the revenue record (REQ-ATTR-01). The feature is parity; the data continuity is the differentiator.

---

## 5. Parity obligations vs differentiation investment

**ANALYSIS** — a module that is parity must still be *credible*, because buyers evaluate differentiation only after the baseline passes. Treat the following as the "entry ticket" list before any differentiation messaging:

| Obligation | Modules | Minimum credible bar |
| --- | --- | --- |
| Working official WhatsApp onboarding | B | Embedded Signup path to first message; template sync working |
| Shared inbox with ownership + SLA | C | No dual ownership; breach data exists |
| Automation builder that publishes without errors | F | Validation blocks bad publishes; test mode |
| Campaign send with audience selection | G | Policy validation enforced; suppression works |
| CRM record from conversation | D | Contact, timeline, deals, custom fields |
| AI agent that answers from knowledge safely | E | Guardrails on prices/policies; escalation works |
| Core dashboards | J | Conversation/agent/campaign counts from real events only |
| Tenant isolation + audit | A | Cross-tenant tests in CI |

Only after these are demonstrably true can the five differentiator modules be sold without the buyer discovering a hollow baseline. S1 §8 explicitly forbids marking unfinished work as complete, which makes this section a release gate rather than a marketing preference.

---

## 6. Gap register (what the market expects and the plan does not yet fully cover)

| ID | Gap | Why it matters (sourced) | Proposed response | Status |
| --- | --- | --- | --- | --- |
| G-01 | Omnichannel depth | respond.io and SleekFlow are omnichannel; WATI-replacement article in S1 citation list | Either fund K earlier or explicitly position as WhatsApp-deep | Open decision |
| G-02 | Ecommerce order/cart flows | Interakt and SleekFlow oriented to commerce; ecommerce/Shopify are named segments | Scope L to order status + cart recovery before claiming ecommerce support | Open decision |
| G-03 | Voice / calling channel | Meta documentation exposes Calling (eligibility-limited) [S1 Module B] | Research eligibility; do not promise voice | Unverified |
| G-04 | WhatsApp Groups support | Meta exposes Groups API, eligibility-limited [S1 Module B] | Research; avoid scraping (prohibited) | Unverified |
| G-05 | Marketing Messages API usage | Exposed by Meta, eligibility-limited [S1 Module B] | Track as future campaign channel | Unverified |
| G-06 | Performance/scale benchmarks | Not in sources | Measure and set targets before committing SLAs | to be verified by live research |
| G-07 | Data residency / regional hosting | Not in sources; country rules referenced abstractly [S1 §9] | Research before enterprise sales | to be verified by live research |
| G-08 | Mobile agent app | Not in sources; not in A–O | Confirm whether SMB agents need mobile before adding scope | Unverified |
| G-09 | Payments inside chat | WaDesk lists "Checkout and Billing"; unclear whether chat payments | Research whether competitors offer in-chat payment | Unverified |
| G-10 | Marketplace/app directory listings | Not in sources | Determine whether listing drives acquisition in target markets | to be verified by live research |

---

## 7. False-parity risk register

| Risk | Consequence | Control |
| --- | --- | --- |
| Claiming "omnichannel" with WhatsApp only | Violates S1 Module K's parity rule; destroys credibility on first demo | Marketing copy must enumerate live channels |
| Claiming "AI sales agent" when the agent only answers FAQ | Buyer churn at activation | Agent capability matrix published internally; sales script constrained |
| Claiming "white-label" when only the logo changes | Agency deals collapse at diligence | Define white-label tiers explicitly (logo → domain → client billing) |
| Claiming analytics when dashboards show counts only | Attribution promise unmet | Gate the J module's marketing on attribution being live |
| Claiming compliance certification | Explicitly prohibited [S1 §8] | Legal review before any certification wording |

---

## 8. Implications carried into prioritisation

1. Differentiation is **seam-based**, not module-based: attribution (D×G×J), consent (B×G), agency economics (A×N).
2. Five modules are parity gates and must be *credible* before differentiation sells.
3. Two modules are competitive liabilities (K, L) that require an explicit strategic decision rather than silent deferral.
4. Every differentiator verdict in this document is **C2 (hypothesis)**, so `PRIORITIZATION_MATRIX.md` must treat differentiation scores as provisional until CB-01..CB-13 in `COMPETITOR_ANALYSIS.md` are completed.

---

## 9. Verification backlog (consolidated)

| # | Task | Blocks which verdict |
| --- | --- | --- |
| V-01 | Teardown of white-label depth for all 9 (logo / domain / client billing / reseller console) | N |
| V-02 | AI agent configuration surface per competitor (tools, permissions, thresholds, handover) | E |
| V-03 | Attribution: conversation→deal→revenue reporting existence per competitor | D, J |
| V-04 | Pre-send cost estimate / per-campaign cost reporting existence | G |
| V-05 | Follow-up / sequence automation existence | H |
| V-06 | Omnichannel channel-by-channel parity per competitor | K |
| V-07 | Ecommerce flow depth (order status, cart recovery, catalogue) | L |
| V-08 | Public API and webhook surface per competitor | M |
| V-09 | Booking depth (calendar sync, rescheduling, no-show handling) | I |
| V-10 | Consent audit / export capability per competitor | G depth claim |
| V-11 | Gallabox, Zoko, Kommo full profiles (no source data exists) | All modules for those three |
| V-12 | Usability benchmark: time-to-first-published-workflow vs 2 competitors | F differentiation |
