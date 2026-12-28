# PRIORITIZATION_MATRIX — Scored Feature Clusters and Phase 1/2/3 Build Order

**Status:** Phase 0 research deliverable
**Compilation date:** 2026-12-01
**Sources:** `Research.txt` (S1), `Pormpt.txt` §1–4 and §10 (S2), and this project's `FEATURE_GAP_ANALYSIS.md`, `CUSTOMER_REQUIREMENTS.md`, `PRODUCT_POSITIONING.md`
**Nature of the output:** a decision aid, not a schedule. No team size, velocity or sprint length exists in the sources, so all sequencing is **relative order**, never dates.

---

## 1. Method

### 1.1 Unit of analysis

Scoring is done on **feature clusters**, not individual modules, because several source modules (A, E, G, J, N) contain both a commodity core and a differentiator that must be sequenced differently. Eighteen clusters cover all fifteen modules A–O with no overlap.

### 1.2 Criteria and weights

Every criterion is scored **1–5 where 5 is most favourable to building early**. For the four cost-like criteria the scale is deliberately inverted (5 = cheap/simple/safe) so that a single weighted sum is meaningful.

| Code | Criterion | Weight | Direction | 1 | 3 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| **DEM** | Customer demand | 0.22 | 5 = strongest | Speculative; no sourced pain | Implied by category norms | Sourced pain with public evidence (P1–P8) |
| **COM** | Commercial value | 0.20 | 5 = highest | Nice-to-have | Supports upsell | Blocks purchase / defines a paid tier |
| **DIF** | Differentiation | 0.15 | 5 = highest | Commodity (competitors all advertise it) | Depth advantage | No sourced competitor coverage + tied to a pillar |
| **CPX** | Technical complexity *(inverted: "buildability")* | 0.13 | 5 = simplest | Multi-system, novel, high uncertainty | Moderate | Well-understood CRUD/config work |
| **CST** | Dev cost *(inverted)* | 0.12 | 5 = cheapest | Multi-quarter | One quarter-ish | Days |
| **RSK** | Operational risk *(inverted)* | 0.08 | 5 = safest | Failure harms customers or platform status | Recoverable with support load | Internal-only blast radius |
| **SCL** | Scalability *(inverted: "scales cleanly")* | 0.10 | 5 = scales cleanly | Per-tenant linear cost with no leverage | Metered, manageable | Naturally multi-tenant, cheap at volume |

Weights sum to 1.00. Rationale: demand and commercial value dominate because the product has no revenue yet; differentiation carries less weight than demand because `FEATURE_GAP_ANALYSIS` showed every differentiator verdict is still a hypothesis (C2).

### 1.3 Scoring integrity statement

All twenty-one scores per criterion are **judgement (ANALYSIS)**. Only the *evidence column* is sourced. Where a criterion could not be evidenced from the sources it was scored conservatively (3 or below). The matrix is therefore reproducible in method but not objective in value — that is stated openly rather than dressed as measurement.

---

## 2. Scored matrix

| Rank | Cluster | Modules | DEM | COM | DIF | CPX | CST | RSK | SCL | **Weighted** | Evidence basis |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | **C09** Cost transparency & pre-send estimate | G, J | 4 | 5 | 5 | 5 | 5 | 4 | 5 | **4.70** | S1 §2 (estimate cost before sending); no competitor coverage |
| 2 | **C12** Analytics, attribution, margin | J, D, M | 4 | 5 | 5 | 3 | 3 | 4 | 5 | **4.20** | S1 §1 P3; WATI gap "business-wide analytics" |
| 3 | **C08** Campaign engine + consent provenance | G, B | 5 | 5 | 4 | 3 | 3 | 3 | 4 | **4.09** | S1 §1 P8; §2 consent/24h window; broadcasts are parity |
| 4 | **C04** CRM 360, pipeline, explainable scoring | D | 5 | 4 | 4 | 3 | 3 | 4 | 4 | **3.97** | S1 §1 P3/P7; Interakt/AiSensy gaps (lead mgmt, pipeline) |
| 5 | **C10** AI follow-up engine | H | 4 | 4 | 4 | 3 | 4 | 4 | 4 | **3.87** | S1 §1 P1; no competitor coverage for follow-up automation |
| 6 | **C03** Shared inbox, ownership, SLA | C | 5 | 4 | 2 | 4 | 4 | 4 | 3 | **3.82** | S1 §1 P2; WATI "strong shared inbox" = parity |
| 7 | **C14** Link generation & lead capture | O | 3 | 3 | 2 | 5 | 5 | 5 | 5 | **3.71** | WaDesk "Link Generator"/"Ad Tracking"; attribution input |
| 8 | **C02** WhatsApp Cloud API + policy engine | B | 5 | 4 | 3 | 3 | 3 | 2 | 4 | **3.66** | S1 §2 (official only, rate config, opt-in, 24h window) |
| 9 | **C06** AI governance: permissions, approvals, explainability | E | 3 | 4 | 5 | 3 | 3 | 3 | 4 | **3.60** | S1 Module E (permission matrix, approval policy, action log) |
| 10 | **C05** AI Agent Studio core | E | 5 | 5 | 3 | 2 | 2 | 3 | 3 | **3.59** | S1 Module E (12 agent types, RAG, provider abstraction) |
| 11 | **C17** White-label & agency OS | N, A | 3 | 5 | 5 | 2 | 2 | 3 | 3 | **3.45** | S1 §3.5, Module N; WaDesk 'White-label' = shallow parity |
| 12 | **C18** Metering, plans, entitlements | A | 4 | 4 | 3 | 2 | 3 | 3 | 4 | **3.39** | S2 §10 (10 metered dimensions, separated charge layers) |
| 13 | **C07** Visual workflow builder | F | 5 | 4 | 2 | 2 | 2 | 4 | 3 | **3.32** | S1 §1 P4; WATI/respond.io/WaDesk all ship automation |
| 14 | **C01** Tenancy, RBAC, audit | A | 5 | 3 | 1 | 3 | 3 | 2 | 5 | **3.26** | S1 §9 tenant isolation; §8 audit — a gate, not a selling point |
| 15 | **C13** Integrations, public API, webhooks | M | 3 | 3 | 2 | 3 | 3 | 4 | 5 | **3.13** | S1 Module M; no competitor API described (C3) |
| 16 | **C11** Booking & appointments | I | 3 | 2 | 1 | 4 | 4 | 4 | 4 | **2.93** | WaDesk "Booking and Appointment Reminders" = parity |
| 17 | **C15** Ecommerce automation | L | 3 | 4 | 2 | 2 | 2 | 3 | 3 | **2.80** | Interakt ecommerce integrations; SleekFlow social commerce |
| 18 | **C16** Omnichannel expansion | K | 4 | 4 | 1 | 1 | 1 | 2 | 2 | **2.44** | respond.io/SleekFlow omnichannel; channel parity is per-channel work |

### 2.1 Sensitivity check

Re-weighting toward differentiation (DIF 0.15→0.30, DEM 0.22→0.14, COM 0.20→0.13, others scaled) produces:

| Rank under alternate weights | Cluster | Alt score | Movement |
| --- | --- | --- | --- |
| 1 | C09 | 4.79 | — |
| 2 | C12 | 4.37 | — |
| 3 | C08 | 3.99 | — |
| 4 | C04 | 3.93 | — |
| 5 | C10 | 3.89 | — |
| 6 | **C06** | 3.88 | ▲ 3 places |
| 7 | **C17** | 3.65 | ▲ 4 places |
| 8 | C14 | 3.56 | ▼ 1 |

**ANALYSIS:** the top five are stable under both weightings, which is the useful result — the build order does not depend on arguing about weights. Only C06 (AI governance) and C17 (agency OS) are weight-sensitive; both rise if differentiation is valued more highly, which is exactly the strategic question the phase gates below resolve.

---

## 3. Dependency constraints (override the scores)

Scores rank *value*, dependencies rank *possibility*. The following edges are hard and override any score ordering:

| Constraint | Reason | Source |
| --- | --- | --- |
| C01 → everything | No tenant isolation, no SaaS | S1 §9 |
| C02 → C03, C08, C10, C14 | No official messaging path, no inbox/campaign | S1 §2 |
| C02 → C09 | Cost estimation needs categories and rates | S1 §2 |
| C04 → C12 | Attribution needs deals and contacts to attribute to | S1 Module J |
| C08 → C12 (attribution of campaigns) | Campaign identifiers must exist before revenue can be mapped | S1 Module J |
| C04 → C10 | Follow-up needs lead state | S1 Module H |
| C01 → C18 | Metering is per tenant | S2 §10 |
| C03 → C05, C06 | Agents operate inside conversations with ownership | S1 Module E/C |
| C05 → C06 (partial) | Governance attaches to agents that exist | S1 Module E |
| C18 → C17 | Client billing needs metering | S2 §10 |
| C04, C12 → C15 | Ecommerce revenue feeds attribution meaningfully only when attribution exists | S1 Module L/J |

**Consequence:** C09 (rank 1) cannot ship in Phase 1 despite its score, because C02 must exist first. C01 (rank 14) is nonetheless Phase 1 because it gates everything.

---

## 4. Phase 1 / 2 / 3 build order

Aligned to the source's implementation phases (Phase 0 source audit → 1 foundation → 2 core CRM → 3 WhatsApp integration → 4 AI platform → 5 automation & campaigns → 6 commercial SaaS → 7 advanced → 8 production readiness) [S1 §6/§7].

### Phase 1 — "Legitimate core loop" (must ship before any selling)

| Order | Cluster | Weighted | Why now | Exit criteria (gate to Phase 2) |
| --- | --- | --- | --- | --- |
| 1.1 | **C01** Tenancy, RBAC, audit | 3.26 | Gates everything; legal exposure if late | Cross-tenant access denial tests in CI; audit log append-only |
| 1.2 | **C02** WhatsApp Cloud API + policy engine | 3.66 | Official path is the only lawful path; policy service must exist before any send code | Embedded Signup → first message; policy validation blocks consent/window/rate violations; no rate literal in code |
| 1.3 | **C03** Shared inbox, ownership, SLA | 3.82 | The product's daily surface; parity floor | No dual ownership state; breach events recorded |
| 1.4 | **C04** CRM 360, pipeline, explainable scoring | 3.97 | Turns conversations into records that can be attributed | Every lead score shows its factors; stage transitions logged |
| 1.5 | **C14** Link generation & lead capture | 3.71 | Cheap, and it starts the attribution chain | Click ID persists from link → conversation record |
| 1.6 | **C18-lite** Usage counters | 3.39 | Needed for plan limits and to avoid unbounded AI cost later | Per-tenant counters for messages/conversations/tokens |

**Explicitly not in Phase 1:** AI agents beyond a single FAQ responder, workflow builder, campaigns at scale, agency tier, ecommerce, omnichannel, booking.

### Phase 2 — "Differentiation compounding"

| Order | Cluster | Weighted | Why now | Exit criteria |
| --- | --- | --- | --- | --- |
| 2.1 | **C09** Cost transparency & pre-send estimate | 4.70 | Highest score; cheapest differentiator to build; directly proves pillar P-3 | Estimate shows eligible/excluded counts, rate version, and cap enforcement |
| 2.2 | **C08** Campaign engine + consent provenance | 4.09 | Consent must precede volume; campaign IDs needed for attribution | Sends blocked without consent provenance; suppression effective pre-dispatch |
| 2.3 | **C05** AI Agent Studio core | 3.59 | Pillar P-1 requires real agents, not FAQ bots | Agent config surface complete; provider fallback works; guardrails refuse unverifiable answers |
| 2.4 | **C06** AI governance | 3.60 | Governance is what makes P-1 defensible; shipping agents without it creates the exact liability the pillar claims to remove | Permission matrix enforced at tool-call level; action log exportable |
| 2.5 | **C12** Attribution analytics v1 | 4.20 | Converts features into outcome claims; depends on 2.1/2.2/1.4 | Revenue attributable per conversation/campaign/template; unattributed bucket explicit |
| 2.6 | **C10** AI follow-up | 3.87 | Serves P1 with the highest-scoring pain; depends on C04 | No duplicate sends on retry; reminder/escalation audit trail |
| 2.7 | **C07** Visual workflow builder | 3.32 | Parity, but campaigns and follow-up become fragile without it | Publish validation blocks invalid flows; test mode sends nothing real |
| 2.8 | **C18-full** Plans, entitlements, billing | 3.39 | Commercial SaaS launch | Entitlement-driven gating; card data never stored; charge layers separated |

### Phase 3 — "Expansion and monetisation multipliers"

| Order | Cluster | Weighted | Why later | Trigger to start |
| --- | --- | --- | --- | --- |
| 3.1 | **C13** Public API, webhooks | 3.13 | Value depends on something to integrate | First agency/integration request; attribution needs third-party data |
| 3.2 | **C17** White-label & agency OS | 3.45 | Requires C18-full; highest commercial leverage but deepest surface | ≥3 signed agency partners (or equivalent sourced demand) |
| 3.3 | **C11** Booking & appointments | 2.93 | Parity, segment-specific | Booking-heavy segment (services, education) shows measurable demand |
| 3.4 | **C15** Ecommerce automation | 2.80 | Needs attribution to be meaningful; crowded competitive ground | Attribution live and ecommerce segment validated |
| 3.5 | **C16** Omnichannel expansion | 2.44 | Highest cost per unit of value; per-channel parity obligation forbids partial claims | WhatsApp channel profitable; competitive losses traced specifically to channel coverage |

### 4.1 Phase-to-module coverage check

| Module | Phase introduced | Phase completed |
| --- | --- | --- |
| A | 1 (core) | 2 (billing), 3 (agency hierarchy) |
| B | 1 | 1 |
| C | 1 | 2 (SLA depth) |
| D | 1 | 2 (summaries, scoring depth) |
| E | 2 (core) | 2 (governance) |
| F | 2 | 2 |
| G | 2 | 2 |
| H | 2 | 2 |
| I | 3 | 3 |
| J | 2 (attribution) | 3 (margin, advanced BI) |
| K | 3 | 3 |
| L | 3 | 3 |
| M | 3 | 3 |
| N | 3 | 3 |
| O | 1 | 1 |

**Note:** this means by end of Phase 2 the product covers ten of fifteen modules with the three pillars fully funded, and the five remaining modules are all "breadth" modules — a coherent story: depth first, breadth later, and never a false breadth claim meanwhile.

---

## 5. Do-not-build list (with revisit triggers)

| Item | Why not now | Revisit when |
| --- | --- | --- |
| Omnichannel beyond WhatsApp | Cost per channel is high; partial parity is prohibited [S1 Module K] | Channel-specific deal losses are quantified |
| Enterprise SSO/SCIM, data residency | Unverified requirements [GAP-07]; enterprise ICP deferred | An enterprise deal is real and funded |
| Voice/calling | Eligibility-limited at Meta [GAP-03] | Eligibility verified and a segment demands it |
| WhatsApp Groups support | Eligibility-limited; scraping prohibited [GAP-04] | Eligibility verified |
| Marketplaces/app directory listings | Value unverified | Organic acquisition saturates |
| Mobile agent app | Not in A–O; unverified need [GAP-08] | Mobile usage data shows agent demand |
| In-chat payments | WaDesk lists "Checkout and Billing"; unclear [GAP-09] | Competitor verification shows buyer expectation |
| Custom vertical CRMs (real estate/education specific) | Scope explosion | Two verticals show >30% of pipeline (threshold is a proposal, not sourced) |

---

## 6. Risks in this prioritisation

| Risk | Nature | Mitigation |
| --- | --- | --- |
| Scores are judgement (ANALYSIS) | Reproducible in method, not objective | Re-score after CB-01..CB-13 research; the top five are weight-stable (§2.1) |
| Differentiation verdicts are C2 hypotheses | A competitor may already ship the wedge | Complete verification backlog before external claims |
| Demand scores rely on public complaint threads | Complaints ≠ purchase intent | Validate with buyer conversations before Phase 2 commitment |
| Phase 1 looks "unexciting" | Temptation to skip to AI features | Phase 1 gates are legal and structural; skipping them makes Phase 2 unsellable |
| Commercial launch depends on pricing research | Prices are absent from sources | PR-1..PR-7 in `PRODUCT_POSITIONING.md` §5.4 must complete before Phase 2.8 |
| No capacity data | Cannot convert order to calendar | Sequence within phases by weight; estimate only after team composition is known |

---

## 7. Summary answer

**Build order:**

- **Phase 1:** tenancy/audit → WhatsApp official integration + policy engine → shared inbox with ownership/SLA → CRM 360 with explainable scoring → link/lead capture → usage counters.
- **Phase 2:** cost transparency → campaigns with consent provenance → AI agent studio → AI governance → attribution analytics → AI follow-up → workflow builder → plans/entitlements/billing.
- **Phase 3:** public API → white-label agency OS → booking → ecommerce → omnichannel.

**Why this order:** the three highest-value clusters (cost transparency 4.70, attribution 4.20, campaigns+consent 4.09) all depend on data structures created in Phase 1, so they must follow the "unexciting" foundation rather than replace it. Differentiation is funded in Phase 2 while breadth is deferred to Phase 3 — the reverse would spend the budget on parity and leave nothing defensible to sell.
