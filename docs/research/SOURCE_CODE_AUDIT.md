# SOURCE_CODE_AUDIT — WaDesk SaaS v1.9 (Legacy Platform)

**Audit target:** `D:\GitHub Profile\NexoraFlow\_reference\WaDesk`
**Audit type:** Read-only reverse-engineering / factual source inspection
**Audit date:** 2026-12-01
**Document owner:** Phase 0 – Technical Discovery (NexoraFlow)
**Status:** Complete for scope defined below; unverifiable items are marked explicitly.

---

## 0. Scope, method and evidence rules

### 0.1 Method

The audit was performed by static inspection of the shipped source package only. The legacy tree was **not executed** — no database was migrated, no queue worker was started, no external API was called. Every statement below is derived from reading files inside `_reference\WaDesk`, and the file path that supports each statement is cited inline.

Facts were gathered with directory enumeration, `rg`-style text search, migration parsing (`Schema::create` blocks), and direct reads of the entry points (`bootstrap/app.php`, `routes/*`, `composer.json`, `package.json`, `node/*`).

### 0.2 Size baseline (measured)

| Metric | Value | Source |
|---|---|---|
| Total files under `_reference\WaDesk` (incl. `vendor`, `node_modules`) | 51,254 | recursive enumeration |
| PHP model classes | 247 | `app\Models\*.php` |
| Service classes | 331 across 65 service packages | `app\Services\**` |
| HTTP controllers | 285 (plus 33 middleware, 13 form requests, 11 API resources) | `app\Http\**` |
| Route files | 22 | `routes\*.php` |
| Route definitions (`Route::get/post/put/patch/delete/match/any/resource/view`) | 1,439 total; 809 in `routes\web.php` alone; 27 `Route::prefix()` groups in `web.php` | regex count |
| Migrations | 452 | `database\migrations\*.php` |
| Tables created by migrations | 272 | parsed `Schema::create(...)` |
| PHP test files | 19 | `tests\**\*.php` |
| Console commands | 17 | `app\Console\Commands\**` |
| Queue jobs | 4 | `app\Jobs\*.php` |
| Domain events | 9 | `app\Events\**` |

### 0.3 Explicit limitations (could not verify)

| Item | Why it could not be verified |
|---|---|
| Real runtime behaviour of the Baileys bridge | Requires a live Node service + WhatsApp session; only static code read (`node\index.js`, `node\classes\BaileysClientManager.js`, `node\services\*`). |
| Actual provider credentials / production secrets | Not present; `.env` contains key names, values were not exfiltrated or judged. |
| Production row counts, slow queries, index effectiveness | No database dump shipped. |
| Whether the shipped `config\license.json` decrypts successfully | File exists (280 bytes) but decryption requires the application key at runtime. |
| Coverage/quality of the 19 test files | Not executed (PHPUnit not run). |
| Whether all 272 tables are still used | No production data; some tables may be dead (e.g. `bsp_rate_cards` is documented as superseded — see `routes\bsp.php`). |
| Front-end behavioural detail of React/Vite islands | Only dependency manifest and asset references inspected. |

---

## 1. Technology stack and dependencies

### 1.1 Core runtime

| Layer | Technology | Evidence |
|---|---|---|
| Language | PHP `^8.2` | `composer.json` (`"php": "^8.2"`) |
| Framework | Laravel `^12.0` | `composer.json` (`laravel/framework: ^12.0`) |
| Package identity | `laravel/laravel`, MIT | `composer.json` — the package still carries the default skeleton name, i.e. it was never re-identified for distribution |
| Database | MySQL (default `DB_CONNECTION=mysql`) | `.env`, `.env.example` |
| Cache / Queue | Configurable; `predis/predis ^3.6` present | `composer.json` |
| Broadcasting | Pusher protocol (`pusher/pusher-php-server ^7.2`) + `laravel-echo`/`pusher-js` client | `composer.json`, `package.json` |
| Front-end build | Vite 7 + `laravel-vite-plugin` + Tailwind CSS 4 | `package.json` |
| Front-end UI | React 18 islands mixed with Blade; ApexCharts; GrapesJS (+ MJML) | `package.json` |
| Real-time transport | WebSocket (Pusher-compatible) + browser push (`minishlink/web-push ^11.0`) | `composer.json` |
| Node micro-service | Express 5 + `ws` + Baileys (WhatsApp Web) | `node\package.json`, `node\index.js` |

### 1.2 Composer dependencies (production) and their role

| Package | Version | Role in the product |
|---|---|---|
| `laravel/sanctum` | `^4.3` | Token auth for the mobile/app API (`routes\app.php` line-level use of `auth:sanctum`) |
| `spatie/laravel-permission` | `^6.25` | `HasRoles` on `User`; permission tables migration `2026_05_06_050907_create_permission_tables.php` |
| `barryvdh/laravel-dompdf` | `^3.1` | Invoice / sales-document PDF rendering |
| `smalot/pdfparser` | `^2.0` | PDF text extraction (SupportBot ingestion: `app\Services\SupportBot\SourceIngestor.php` allows `pdf`) |
| `webklex/php-imap` | `^6.2` | Shared-inbox email channel (`app\Services\Email\*`, `email_accounts` table) |
| `league/flysystem-aws-s3-v3` | `^3.0` | S3 media storage |
| `predis/predis` | `^3.6` | Redis client (cache/queue/session options) |
| `pusher/pusher-php-server` | `^7.2` | Server-side broadcast for the team inbox |
| `minishlink/web-push` | `^11.0` | Web-push notifications (`push_subscriptions`, `user_device_tokens`) |
| `doctrine/dbal` | `^4.4` | Schema introspection for legacy column changes |
| `dedoc/scramble` | `^0.13.27` | Auto-generated API documentation (`config\scramble.php`) |
| `laravel/tinker` | `^2.10.1` | Dev/ops REPL |

Dev dependencies: `phpunit/phpunit`, `mockery`, `fakerphp/faker`, `nunomaduro/collision`, `laravel/pail`, `laravel/pint`, `laravel/sail`.

### 1.3 NPM dependencies (selected, with purpose)

`react`/`react-dom` 18 (islands), `apexcharts` (analytics), `grapesjs` + `grapesjs-mjml` (**drag-and-drop email/flow template builder**), `intl-tel-input` (E.164 phone input), `emoji-picker-element`, `giphy` (GIF replies), `qrcode` (device pairing), `tom-select`, `driver.js` (product tours), `country-state-city` (address forms), `axios`, `laravel-echo`, `pusher-js`.

### 1.4 Node bridge dependencies (`node\package.json`)

| Dependency | Note |
|---|---|
| `baileys` → `github:WhiskeySockets/Baileys` | **Unofficial** WhatsApp Web multi-device protocol; pinned to a GitHub branch, not a registry release |
| `@itsukichan/baileys` | Second Baileys fork present in the same service |
| `express` 5 / `ws` / `pino` | HTTP + WebSocket + structured logging |
| `sharp` | Server-side image processing (thumbnails, media prep) |
| `socks-proxy-agent`, `https-proxy-agent` | Per-device proxy egress |
| `@roamhq/wrtc` | WebRTC (WhatsApp calling bridge — `node\services\wabaCallBridge.js`) |
| `teleproto` | Telegram MTProto client (personal-account Telegram login: `node\services\telegramAccountService.js`, `telegramBotFatherService.js`) |
| `@distube/ytdl-core`, `unfurl.js` | Media download / link preview enrichment |
| `node-cron` | In-process scheduling inside the bridge |

### 1.5 Environment surface

`.env` key names observed (values not inspected): `APP_*`, `DB_*`, `SESSION_*`, `BROADCAST_CONNECTION`, `FILESYSTEM_DISK`, `QUEUE_CONNECTION`, `CACHE_STORE`, `REDIS_*`, `MAIL_*`, `AWS_*`, `SERVER_URL`, `NODE_WEBHOOK_TOKEN`, `META_GRAPH_VERSION`, `APP_TIMEZONE`, `DB_SOCKET`.

`.env` reports `APP_ENV=production`, `APP_DEBUG=false`; `.env.example` ships `APP_ENV=local`, `APP_DEBUG=true`.

> **Risk flag:** `.env` is physically present inside the distributed source tree (`_reference\WaDesk\.env`). A shipped `.env` is a packaging defect regardless of whether the values are placeholders.

### 1.6 Stack-level observations

1. **Three runtimes in one product**: PHP (Laravel), Node (Express + Baileys), and a Chrome extension. Cross-runtime coupling happens over plain HTTP guarded by a shared token (`NODE_WEBHOOK_TOKEN`, `X-Node-Token`).
2. **Two package managers plus a browser extension plus two add-on trees** (`addon\`, `extension\`, `google-sheets-addon\`, `integrations\n8n-nodes-wadesk\`) — a wide supply-chain surface.
3. **Modern framework, legacy discipline**: Laravel 12/PHP 8.2 and Tailwind 4 are current, but the application structure is pre-Laravel-11 style (service/controller sprawl, no domain modules, no scheduler).

---

## 2. Directory and module layout

### 2.1 Top level

| Path | Purpose (verified) |
|---|---|
| `app\` | Application code: 247 models, 285 controllers, 331 services, 33 middleware, 17 console commands, 9 events, 4 jobs |
| `bootstrap\app.php` | Routing + middleware registration hub (channel route files are wired here) |
| `config\` | 40 config files incl. `plan_gates.php`, `license.php`, `meta_targeting.php`, `storefront.php`, `wdsync.php`, `scramble.php` |
| `database\migrations\` | 452 migrations creating 272 tables |
| `routes\` | 22 route files (web, admin, api, api_v1, app, bsp, channels, console, plus 14 channel/extension route files) |
| `resources\`, `public\` | Blade views, Vite assets, public storefront/widget assets |
| `node\` | Express bridge: `index.js`, `classes\BaileysClientManager.js` (130 KB), `controllers\` (18 files), `services\` (25 files), `baileys_auth\` (session store) |
| `extension\` | Chrome MV3 extension "WaDesk Companion — Bulk Sender & Contact Scraper for WhatsApp Web" (`extension\manifest.json`) |
| `integrations\n8n-nodes-wadesk\` | n8n community node package |
| `google-sheets-addon\` | Google Sheets add-on |
| `addon\` | Empty directory — the former BSP add-on was merged into core (`routes\bsp.php` header comment, `app\Bsp\`) |
| `lang\`, `storage\`, `tests\`, `vendor\`, `node_modules\` | Standard / dependency trees |

### 2.2 `app\` composition

| Namespace | Files | Notes |
|---|---|---|
| `Models` | 247 | Non-uniform: some models are tenant-scoped via `scopeForUser`, some via `scopeForWorkspace` |
| `Services` | 331 (65 packages) | Package names: `AiChat, AiCrm, AiTraining, Api, Appointments, Auth, Billing, Calling, Campaign, Checkout, Commerce, Crm, Deals, Drip, Email, Facebook, Flow, Flows, Forms, Frontend, Google, GoogleCalendar, Hubspot, Inbox, Instaflow, Integrations, Invoice, LeadFinder, LeadScoring, Line, LinkedIn, Mailtrixy, Meta, OpenAiAds, Ordering, Payment, Push, Scheduled, Sdr, Shipping, Shopify, Sms, Social, Store, Storefront, SupportBot, Telegram, Threads, Tiktok, Translation, Viber, Voice, Waba, WaCalling, WeChat, Whatsapp, WhatsAppCatalog, Widget, Woocommerce, X` |
| `Http\Controllers` | 285 | Channel sub-folders: `Admin, Api, Email, Facebook, Line, LinkedIn, Mailtrixy, Sms, Telegram, Threads, Tiktok, Viber, WeChat, Widget, X, User, LinkedIn` |
| `Http\Middleware` | 33 | Includes tenancy, plan, trial, 2FA, session, IP allowlist, widget CORS |
| `Bsp` | 8 | Reseller/BSP billing module (`app\Bsp\Http\Controllers\...`) |
| `Support` | 44 | Helpers incl. `Scaling`, `Licence`, `fc_helpers.php` |
| `Console\Commands` | 17 | Mostly sweepers/backfills not attached to the scheduler (`routes\console.php`) |

### 2.3 Route file inventory (22 files)

| File | Role |
|---|---|
| `web.php` | Main authenticated app UI (809 definitions, 27 prefix groups) |
| `admin.php` | Platform admin console (`web + auth + admin + ip.allowlist`) |
| `api.php` | Node-bridge + inbound endpoints (token / HMAC authenticated, session-free) |
| `api_v1.php` | Public versioned REST API (`Authorization: Bearer wsk_...` workspace API keys) |
| `app.php` | Mobile/app API (`auth:sanctum` + `app.workspace`), incl. 2FA endpoints |
| `bsp.php` | BSP reseller: `/admin/bsp` P&L + Meta credit-line attach |
| `channels.php` | Broadcast authorization callbacks for inbox channels |
| `console.php` | Scheduler/command wiring (see §7.5) |
| `email.php`, `mailtrixy-email.php` | Email channel + Mailtrixy inbound |
| `facebook.php`, `lead-ads.php` | Facebook/Instagram channel + Meta Lead Ads |
| `line.php`, `linkedin.php`, `threads.php`, `tiktok.php`, `viber.php`, `wechat.php`, `x.php`, `telegram.php`, `sms.php` | One route file per non-WhatsApp channel |
| `widget-flow.php` | Public chatbot widget + widget CORS |

### 2.4 Architectural shape (as observed)

- **Modular monolith, unenforced**: domain boundaries exist only as folder names; a controller freely calls services from several packages (e.g. `WaWebhookController.php` touches `Waba`, `Inbox`, `Commerce`, `Flow`, `Billing`).
- **Two message models coexist**: `messages` (legacy direct send / campaign) and `inbox_messages` (team inbox). Both are surfaced through `app\Services\UnifiedMessageStream.php`, which paginates across **7** underlying tables (§10).
- **Channel-by-channel vertical duplication**: each social channel repeats the same 4–5 concepts (account, broadcast, flow session, reply rule, scheduled post) in its own tables, services and route file.

---

## 3. Feature inventory by domain

Every item below is backed by the named controller/service/model/route file. Where a feature exists but its exact behaviour was not read end-to-end, it is marked *(surface only)*.

### 3.1 Team inbox / omnichannel conversation

| Capability | Evidence |
|---|---|
| Multi-agent shared inbox with presence, assignments, internal notes, mentions, pins, stars, reactions | `app\Http\Controllers\TeamInboxController.php` (335 KB), `app\Services\Inbox\PresenceService.php`, `AssignmentService.php`, tables `inbox_messages`, `conversation_notes`, `conversation_participants`, `agent_statuses` |
| Conversation routing rules (condition/action JSON, first-match or all-match) | `app\Services\Inbox\RoutingEngine.php`, table `routing_rules` (`conditions`, `actions`, `stop_on_match`, `fired_count`) |
| SLA policies + breach tracking + escalation | `app\Services\Inbox\SlaTracker.php`, `app\Console\Commands\ScanSlaBreaches.php`, tables `sla_policies`, `sla_breaches` |
| CSAT collection | table `csat_responses` (`rating`, `comment`, `sent_at`, `responded_at`, `agent_user_id`) |
| Saved replies / canned responses | table `saved_replies`, `app\Services\Inbox\KeywordReplyDispatcher.php` |
| Conversation events audit trail | table `conversation_events` (`actor_type`, `type`, `payload`), `app\Services\Inbox\AuditLogger.php` |
| Conversation translation | `app\Services\Inbox\ConversationTranslationService.php` |
| Duplicate conversation merging | `app\Services\Inbox\DuplicateConversationMerger.php` |
| Opt-out / suppression handling | `app\Services\Inbox\OptOutService.php`, `contacts.is_unsubscribed` |
| Outbound webhook fan-out per event | `app\Services\Inbox\OutboundWebhookDispatcher.php`, tables `outbound_webhooks`, `webhook_deliveries` |
| Unified cross-source message history | `app\Services\UnifiedMessageStream.php`, `app\Http\Controllers\MessageHistoryController.php` |
| Real-time feed + unread badges + browser push | `routes\channels.php` (`workspace.{id}.inbox`), `app\Services\Push\*`, `push_subscriptions` |
| Inbox mirroring to a second number/device | `app\Services\Inbox\InboxMirror.php` |
| Inbox notifications + agent activity recording | `inbox_notifications`, `agent.activity` middleware (`RecordAgentActivity`) |

### 3.2 CRM

| Capability | Evidence |
|---|---|
| Contacts with custom attributes (JSON), groups, tags | `ContactController`, `ContactsController`, `AttributesController`; tables `contacts` (`custom_attributes` json), `contact_groups`, `contact_custom_fields`, `attributes`, `tags`, `contact_tag` |
| Pipelines / stages / deals with currency + probability | `DealsController`, tables `pipelines`, `pipeline_stages` (`probability`, `is_won`, `is_lost`), `deals` (`value_minor`, `source`, `won_at/lost_at`) |
| Deal activities + custom fields + reminders | tables `deal_activities`, `deal_custom_fields`; `app\Console\Commands\DealsRemindTasks.php`, `CrmRemindTasksCommand.php` |
| Lead scoring (rules + events) | `app\Services\LeadScoring\*`, tables `lead_scoring_rules`, `lead_score_events` |
| Lead capture from Meta Lead Ads / CTWA | `adapters` in `app\Services\Meta\*`, `MetaLeadsController`, `routes\lead-ads.php`, tables `meta_lead_forms`, `meta_leads` (`leadgen_id` unique → idempotent ingest) |
| Lead discovery (OSM + Google Places BYOK) | `app\Services\LeadFinder\LeadFinderService.php`, `GooglePlacesLeadSource.php`, table `leads` |
| Companies, projects, tasks, playbooks, CRM briefs | `CompaniesController`, `ProjectsController`, `TasksController`, `BriefsController`; tables `companies`, `projects`, `tasks`, `playbooks`, `crm_briefs` |
| AI-assisted CRM actions | `AiCrmController`, `app\Services\AiCrm\*`, tables `ai_crm_actions` |

### 3.3 Campaigns / bulk messaging

| Capability | Evidence |
|---|---|
| Template broadcast to contact groups/queues with per-recipient status | `BroadcastsController`, tables `broadcasts`, `broadcast_contacts` (`status`, `whatsapp_message_id`, `sent/delivered/read_at`) |
| WhatsApp campaigns with A/B template testing, per-campaign counters | `WaCampaignsController` (364 KB — largest file in the repo), table `wpcampaigns` (`template_id_a`, `template_id_b`, `ab_split`, `clicked_count`, `responded_count`, `node_schedule_id`) |
| Drip / multi-step sequences | `DripCampaignsController`, `app\Services\Drip\DripRunner`, tables `drip_campaigns`, `drip_campaign_steps`, `drip_subscribers`; migration `2026_05_24_090000_merge_drip_into_flows.php` shows drip was folded into the flow engine |
| Campaign follow-ups (event-triggered, delayed, conditional) | `app\Services\Campaign\CampaignFollowupService.php`, `CampaignFollowupSweeper.php`, tables `campaign_followups`, `campaign_followup_runs` |
| Scheduled / recurring messages (once, daily, weekly, monthly, target queues/groups/numbers) | `ScheduledController`, table `scheduled_messages` (rich recurrence columns), `scheduled_message_contacts` |
| Send-time optimisation | `app\Services\Campaign\CampaignBestTimeService.php` |
| SDR cadence campaigns | `app\Services\Sdr\SdrOrchestrator.php`, `SdrCampaignsController`, tables `sdr_campaigns`, `sdr_enrollments` |
| Email campaigns (templates, recipients, batching) | `app\Http\Controllers\Admin\EmailCampaignController.php`, `app\Services\Email\EmailCampaignRunner.php`, `app\Jobs\SendEmailCampaignBatchJob.php`, tables `email_campaigns`, `email_campaign_recipients`, `email_templates` |
| SMS campaigns | `app\Services\Sms\*` (15 files), `DeviceSmsGateway`, tables `device_sms_gateways`, `device_sms_jobs` |
| Per-social-channel broadcasts | `facebook_broadcasts`, `line_broadcasts`, `telegram_broadcasts`, `viber_broadcasts`, `wechat_broadcasts` (+ `*_broadcast_recipients`) |
| Cold-outreach / number warming | `warmer_daily_sends` table, `devices.warmer_config`, `Package::access_whatsapp_warmer` |
| Batch sending via queue jobs | `app\Jobs\SendCampaignBatchJob.php`, `SendCommerceEventJob.php` |

### 3.4 Chatbot / flow builder (automation)

| Capability | Evidence |
|---|---|
| Visual flow graph stored as encrypted JSON (`{flowNodes, flowEdges}`) with publish state, categories, soft deletes | table `flows` (`flow_data`, `is_published`, `published_at`, `category`), `FlowsController` (145 KB), `FlowNodeActionsController` (120 KB) |
| Flow node action library (send message, template, webhook, API call, delay, condition, code) | `app\Http\Controllers\FlowNodeActionsController.php`, `GoogleFlowNodeController.php`, `FlowsCommerceController.php` |
| JavaScript sandbox for a "Code" node | `node\services\codeSandbox.js` + `codeSandboxWorker.js` (Node `vm`, optional `isolated-vm`) |
| Enrollment, per-contact state, parked sessions, delay resume, retry | `app\Services\Flow\FlowEnrollmentService.php`, `FlowDelayResumeService.php`, `FlowRetryService.php`, tables `flow_subscribers`, `flow_parked_sessions`, `flow_delay_resumes`, `flow_retry_logs` |
| Channel-side flow execution (WhatsApp + 8 other channels) | `node\services\flowService.js`, `flowMatch.js`, `instagramFlowService.js`, `facebookFlowService.js`, `telegramFlowService.js`, `tiktokFlowService.js`, `lineFlowService.js`, `wechatFlowService.js`, `viberFlowService.js`, `webchatFlowService.js`, `emailFlowService.js` |
| Keyword auto-replies with exact/fuzzy matching, cooldown, timeout | `AutoReplyController` (135 KB), tables `keyword_replies` (`matching_method`, `fuzzy_similarity`, `cooldown`, `timeout`), `keyword_reply_contents`, `keyword_reply_logs`, `auto_reply_lookups` |
| Auto-responder evaluation + guard rails (avoid double replies, human takeover) | `app\Services\Inbox\AutoResponderEvaluator.php`, `AutoReplyGuard.php` |
| Suppression when Meta's own business agent is active | `FlowEnrollmentService::enroll()` → `Workspace::suppressesOurAutoReply()` / `ai_responder_mode` |
| Public website chat widget (embeddable, CORS-controlled) | `ChatbotWidgetController`, `ChatbotWidgetPublicController`, `routes\widget-flow.php`, `widget.cors` middleware, tables `chatbot_widgets` (`embed_token`, `slug`), `chatbot_widget_visitors` |
| Flow templates gallery | table `flow_templates`, `app\Http\Controllers\Admin\FlowTemplateController.php` |
| External automation ingress | `incoming_webhooks`, `incoming_webhook_events`, `WebhookService::availableEvents()` (40+ event names) |

### 3.5 Templates

| Capability | Evidence |
|---|---|
| WhatsApp template authoring: header/body/footer/buttons/carousel/variable map, media templates, auth templates | `app\Services\Waba\TemplatePayloadBuilder.php`, table `wa_templates` (`template_type`, `carousel_data`, `variable_map`, `meta_category`, `status`, `rejection_reason`) |
| Submit / sync / status refresh with Meta | `TemplateClient.php`, `TemplateSyncSweeper.php`, `app\Http\Controllers\Admin\...`, `TemplatesController::refresh()` |
| Pre-submit linting (Meta rule checks before rejection) | `app\Services\Waba\TemplateLinter.php` |
| Import existing templates from a WABA | `TemplateImporter.php`, `TemplateDataBuilder.php` |
| Sending templates (with components/parameters) | `TemplateSender.php` |
| Click tracking on template links | `SyncWabaTemplateClicks` command, `wa_link_clicks` table, `app\Services\Waba\LinkTracker.php` |
| Non-WhatsApp template types | `chat_templates`, `email_templates`, `flow_templates`, `booking_templates` |

### 3.6 AI capabilities

| Capability | Evidence |
|---|---|
| AI agents per workspace (provider, model, prompt, tone, temperature, max tokens, auto-respond) | `ai_agents` table, `AiAgentService.php` (1,603 lines) |
| AI assistants for chat / replies / suggestions | `app\Services\AiChat\*`, `ai_chat_assistants`, `AiHelpersController`, `SocialComposerAiController` |
| AI CRM (tool/action execution against CRM data) | `app\Services\AiCrm\*`, `ai_crm_actions` |
| AI training sources / knowledge ingestion | `app\Services\AiTraining\*`, `ai_training_sources` |
| Support bot (RAG over uploaded docs + web fallback) | `app\Services\SupportBot\{SupportBotService,Retriever,SourceIngestor,AiAnswerer,LocalAnswerer,WebFallback}.php`, tables `support_bot_sources`, `support_bot_chunks`, `support_bot_logs` |
| Token metering + plan gating | `app\Services\AiTokenMeter.php`, `ai_token_usage` table, `PlanLimitGuard` |
| BYOK provider keys (per workspace) and platform keys | tables `ai_provider_keys` (unique `workspace_id+provider`), `admin_ai_keys` |
| AI voice replies + outbound AI calls | `app\Services\Voice\{AiVoiceReplyService,VoiceDriverFactory,VoiceOutboundDispatcher,VoiceReplyDeferred}.php`, `ai_voice_usage_daily` |
| WhatsApp Calling API with AI fallback | `app\Services\WaCalling\{WaCallingService,AiFallback}.php`, `WaCallingController`, tables `wa_calls`, `wa_call_events`, `wa_call_permissions` |
| AI call assistant with tools + logs | `ai_call_assistants`, `ai_call_assistant_tools`, `ai_call_logs`, `AiCallAssistantController` |
| AI-assisted translation (provider manager + usage billing) | `app\Services\Translation\{TranslationProviderManager,AbstractTranslatorDriver}.php`, tables `translation_providers`, `translation_usage` |
| AI copywriting helpers | `AiHelpersController`, `AiDashboardController` |
| OpenAI Ads management | `app\Services\OpenAiAds\*`, tables `openai_ads_*` (5 tables) |

### 3.7 E-commerce / storefront

| Capability | Evidence |
|---|---|
| Hosted storefront per workspace, custom domain, themes, settings JSON | `StoreController`, `StorefrontPublicController`, table `wa_storefronts` (`slug`, `custom_domain`, `theme_key`, `settings_json`) |
| Product catalogue with variants, sets, stock, Meta retailer sync | `WaProductController`, tables `wa_products` (`meta_retailer_id`, `meta_sync_status`), `wa_product_variants`, `wa_product_sets`, `wa_stock_reservations`, `CatalogResyncCommand` |
| Cart, checkout, orders, pending orders (COD / WhatsApp checkout links) | `CheckoutController`, `WaOrderController`, tables `wa_orders`, `wa_order_items`, `wa_pending_orders`, `wa_customer_profiles`, `app\Services\Commerce\*CheckoutLinkBuilder.php` |
| WhatsApp catalog (Meta commerce) | `app\Services\WhatsappCatalog\*` (8 files), `wa_catalogs` |
| Coupons, reviews, forms, link clicks | `wa_coupons`, `wa_product_reviews`, `wa_forms`, `wa_form_submissions`, `wa_link_clicks` |
| Merchant payment gateways inside the storefront | table `wa_merchant_gateways` (`credentials`, `mode`, `active`) |
| Shopify integration (COD confirmation, cart recovery, stock waitlist, event log) | `ShopifyController`, `app\Services\Shopify\*`, `app\Services\Storefront\*`, tables `shopify_integrations`, `shopify_cod_confirmations`, `shopify_cart_recoveries`, `shopify_stock_waitlist`, `shopify_integration_events/logs`, `shopify.token` middleware (`VerifyShopifySessionToken`) |
| WooCommerce integration (same pattern) | `app\Services\Woocommerce\*` (7 files), `woocommerce_*` tables |
| Commerce event automation (order paid → flow / notification) | `app\Services\Commerce\CommerceEventNotifier.php`, `app\Jobs\SendCommerceEventJob.php`, `app\Events\WaOrderPaid.php` |
| Customer-facing storefront analytics | `wa_storefront_views` |

### 3.8 Bookings / appointments

| Capability | Evidence |
|---|---|
| Appointment calendar with Google Calendar two-way sync | `AppointmentController`, `CalendarController`, `GoogleCalendarOAuthController`, `app\Services\GoogleCalendar\*`, `appointments` (`google_event_id`, `google_calendar_id`) |
| Booking types with duration/buffer/notice/capacity rules | `BookingTypeController`, table `booking_types` (13 scheduling columns), `booking_availability_rules`, `booking_availability_overrides` |
| Public booking API + self-service management + payment | `BookingApiController`, `BookingManageController`, `BookingPaymentController`, `booking_financials`, `slot_reservations` |
| Intake questions, reminders, templates | `booking_questions`, `booking_reminders`, `booking_templates` |
| Third-party booking integrations | `booking_integrations` |

### 3.9 Billing, subscriptions, credits

| Capability | Evidence |
|---|---|
| Plans/packages with per-feature limits and booleans (30+ limit columns: devices, messages, contacts, flows, seats…) | table `packages` (single very wide table), `package_features`, `config\plan_gates.php`, `plan` / `trial` middleware, `EnforcePlanFeature` |
| Usage metering per metric/period | table `plan_usage` (unique `workspace_id+metric+period`), `PlanUsage`, `PlanLimitGuard`, `OverflowBilling` |
| Subscription lifecycle + gateway reconciliation | tables `subscriptions`, `orders`, `payments`; `app\Services\Payment\SubscriptionService.php`, `SubscriptionReconciler.php`, `ReconcileSubscription` middleware |
| 37 payment gateway drivers | `app\Services\Payment\PaymentGatewayManager.php` driver map (Stripe, Razorpay, PayPal, Mollie, Paystack, Flutterwave, Paddle, LemonSqueezy, Xendit, Midtrans, MercadoPago, Iyzico, PayU, Cashfree, PayPhone, etc.) |
| Wallet / credit ledger | table `wallet_transactions` (`kind`, `type`, `amount` signed, `balance_after`, `subject_type/id`), `WalletService` |
| Per-country / per-category message pricing + charges | tables `message_rates` (unique `country_code+category`), `message_charges`; `MessageBillingService`, `MessageCreditRate` |
| Credit top-up packages | table `credit_packages`, `AdminCreditPackagesController` |
| Invoice generation, numbering series, PDF, WhatsApp delivery | `InvoiceController`, `app\Services\Invoice\*` (9 files), tables `invoices` (series/seq/public_token/pdf_sha256), `invoice_items`, `invoice_number_sequences`, `invoice_settings`, `invoice_logs`, `invoice_webhook_events` |
| Referral programme | tables `referrals`, `wallet_transactions`, `ReferralService`, `AffiliateHistoryController`, `CaptureReferral` middleware |
| Add-on purchases | table `workspace_addons` |
| Plan expiry reminders | `app\Console\Commands\RemindPlanExpiryCommand.php`, table `plan_expiry_reminders` |

### 3.10 White-label / agency / BSP

| Capability | Evidence |
|---|---|
| Workspace tenancy with plan, brand colour, locale, timezone, status | table `workspaces`, `workspace_user` (owner/admin/member), `EnsureWorkspaceMembership`, `EnsureWorkspaceRole` |
| Custom-domain white-label resolution | `ResolveTenantDomain` middleware registered as a `web` group middleware in `bootstrap\app.php` |
| Branding removal flag per plan | `packages.remove_branding`; `app\Services\BrandingFooterService.php` |
| BSP / reseller model: attach platform Meta credit line to customer WABAs, reseller P&L, margin from wallet ledger | `routes\bsp.php`, `app\Bsp\Http\Controllers\Admin\BspCreditController.php`, `BspDashboardController.php`, `app\Services\Bsp\*` |
| Admin impersonation of a workspace with banner | `ImpersonationController`, `ImpersonationBanner` middleware, table `impersonation_sessions` |
| Workspace provisioning + flags (block/suspend reason) | `app\Services\WorkspaceProvisioner.php`, `AdminWorkspaceProvisioner.php`, table `workspace_flags` |
| Extension/module mechanism | `ExtensionRegistry`, `ModuleLoader`, table `extensions`, `extension_api_tokens`, `Admin\ExtensionController`, `ExtensionApiController` |
| Platform add-on licensing (Envato/CodeCanyon) | `config\license.php`, `config\license.json` (present, 280 bytes), `app\Support\Licence` |

### 3.11 Admin console

47 controllers under `app\Http\Controllers\Admin` including: overview/health, users, workspaces, payment gateways, currencies, credit packages, pricing FAQ, invoices, billing history, order history, coupons, shipping, frontend editor + theme, blog, legal pages, guidebook, announcements, notification broadcast, languages, translation providers/usage, security settings, storage settings, scaling settings, realtime settings, AI keys, AI dashboard, Meta Ads keys, support-bot settings, prebuilt templates, flow templates, extensions/add-ons, impersonation, audit log, log viewer, update/licence.

Notable: `HealthController` + `ScalingSettingsController` + `LogViewerController` (production diagnostics exposed inside the admin UI), `UpdateController` (in-app updater).

### 3.12 Channel integrations (per-channel route files)

| Channel | Route file | Controllers | Supporting tables |
|---|---|---|---|
| WhatsApp Cloud API (official) | `routes\web.php`, `routes\api.php` (inbound webhook), `wa-campaigns` prefix | `WaWebhookController` (218 KB), `WabaToolsController`, `WhatsAppPayController` | `wa_provider_configs`, `wa_templates`, `wa_calls`, `waba_groups` |
| WhatsApp unofficial (Baileys) | `routes\api.php` (node bridge endpoints) | `DevicesController` (223 KB), `WaCampaignsController`, node `BaileysClientManager` | `devices`, `node\baileys_auth` session files |
| WhatsApp via Twilio | same webhook controller (`receiveTwilio`) | `WaWebhookController` | `wa_provider_configs.provider='twilio'` |
| Instagram DM / comments | `routes\facebook.php`, `routes\lead-ads.php` | `Facebook\*` (9 files), `InstaflowInboundController` | `facebook_pages`, `facebook_comment_rules`, `workspace_ig_accounts` |
| Facebook Messenger / comments | `routes\facebook.php` | `Facebook\*` | `facebook_broadcasts`, `facebook_posts` |
| Telegram (bot + personal MTProto) | `routes\telegram.php` (`/telegram/account/{send-code,sign-in,qr-start,qr-poll,create-bot,check-username}`, flow-node bridge, `_health`), gated by `plan:access_telegram` | `Telegram\*` (5 files) | `telegram_accounts`, `telegram_bots`, `telegram_flow_sessions`, `telegram_broadcasts` |
| LINE | `routes\line.php` | `Line\*` (6 files) | `line_channels`, `line_rich_menus`, `line_flow_sessions`, `line_broadcasts` |
| TikTok | `routes\tiktok.php` | `Tiktok\*` (7 files) | `tiktok_accounts`, `tiktok_posts`, `tiktok_shops` |
| Viber | `routes\viber.php` | `Viber\*` (5 files) | `viber_channels`, `viber_flow_sessions`, `viber_broadcasts` |
| WeChat | `routes\wechat.php` | `WeChat\*` (6 files) | `wechat_channels`, `wechat_flow_sessions`, `wechat_broadcasts` |
| X (Twitter) | `routes\x.php` | `X\*` (5 files) | `x_accounts`, `x_reply_rules`, `x_scheduled_posts`, `x_reply_log` |
| Threads | `routes\threads.php` | `Threads\*` (5 files) | `threads_accounts`, `threads_reply_rules`, `threads_scheduled_posts` |
| LinkedIn | `routes\linkedin.php` | `LinkedIn\*` (4 files) | `linkedin_accounts`, `linkedin_reply_rules`, `linkedin_scheduled_posts` |
| Email (IMAP/SMTP) | `routes\email.php` | `Email\*` (4 files) | `email_accounts`, `workspace_email_accounts`, `email_message_ids` |
| Mailtrixy (email API) | `routes\mailtrixy-email.php` | `Mailtrixy\*` (1 file) | — |
| SMS gateway | `routes\sms.php` | `Sms\*` (4 files) | `device_sms_gateways`, `device_sms_jobs` |
| Web chat widget | `routes\widget-flow.php` | `Widget\*` | `chatbot_widgets`, `chatbot_widget_visitors` |
| Google Sheets | `routes\api.php` (`SheetsAddonController`) + `google-sheets-addon\` | `Api\SheetsAddonController` | `google_form_sessions` |
| HubSpot / Slack / Trello | no dedicated route file | `app\Services\{Hubspot,Integrations}\*` | `hubspot_*`, `slack_*`, `trello_*` |
| n8n | `integrations\n8n-nodes-wadesk\` | — | `api_keys`, `outbound_webhooks` |

### 3.13 Other modules present

Team chat (internal messenger: `team_chat_channels/messages/reactions/reads/invitations`, `TeamChatController`), support desk (`support_tickets`, `support_messages`, `support_agents`, `support_assignments`, `SupportTicketController`), sales documents (`sales_docs`, `SalesDocsController`), forms builder (`wa_forms`, `Forms` services), shipping rules (`ShippingSettingsController`, `app\Services\Shipping\*`), public marketing site CMS (`frontend_content`, `FrontendController`, `FrontendEditorController`, `blog_posts`, `legal_pages`, `pricing_faqs`, `guidebook_articles`), mobile/PWA surfaces (`TeamInboxPwaController`, `routes\app.php`, `user_otps`, `user_device_tokens`), and Meta/OpenAI ad management (`meta_campaigns`, `openai_ads_campaigns`).

---

## 4. Database design summary

**Scale:** 452 migrations → **272 tables** (parsed from `Schema::create`). Migration filenames run to `2026_10_21_010000_...`, i.e. the schema is authored with future-dated timestamps and is non-chronological in intent; it functions as ad-hoc schema history rather than as a controlled evolution log.

**Tenancy model:** `workspaces` (owner + plan + branding) is the tenant root; `workspace_user` is the membership pivot with `role` (`owner/admin/member`). A large minority of legacy tables are keyed by `user_id` only (`contacts`, `broadcasts`, `devices`, `wa_templates`, `flows`, `conversations`, `messages`) — i.e. **pre-multi-tenant tables never migrated to `workspace_id`**. Newer tables (`deals`, `pipelines`, `invoices`, `wa_products`, `chatbot_widgets`, `appointments`) are `workspace_id`-keyed. This split is the single most consequential data-design problem for a rewrite.

### 4.1 The 40 most important tables

| # | Table | Purpose / key columns |
|---|---|---|
| 1 | `users` | Platform identity; Laravel defaults + Spatie `HasRoles`; soft deletes |
| 2 | `workspaces` | Tenant root: `owner_user_id`, `slug`, `plan`, `timezone`, `locale`, `brand_color`, `status`, `last_active_at` |
| 3 | `workspace_user` | Membership + role (`owner/admin/member`), `invited_at`, `joined_at`, unique (`workspace_id`,`user_id`) |
| 4 | `workspace_flags` | Suspension/block flags with `reason`, `flagged_by`, `cleared_at` |
| 5 | `contacts` | CRM person: name parts, `mobile`, `email`, `country_code`, `is_unsubscribed`, `custom_attributes` (JSON), `contact_group` (**longText CSV** — duplicated truth vs `contact_groups`) |
| 6 | `contact_groups` | Segment/list definitions (`user_group`, `color`, `status`) |
| 7 | `contact_custom_fields` / `attributes` | Field definitions (`attribute_key` unique per user) vs per-contact JSON values |
| 8 | `tags` / `contact_tag` / `conversation_tag` | Free-form labelling, polymorphic-ish pivots |
| 9 | `conversations` | Legacy thread: `device_id`, `contact_group_id`, `platform` (`W`/`WB`/`T`), `status`, `recipients_count`, `last_message_at` |
| 10 | `messages` | Legacy message rows: direction, `to_number`/`from_number`, `body`, `media_type`, status timestamps (`sent/delivered/read`) |
| 11 | `inbox_messages` | Team-inbox message rows: `conversation_id`, `agent_id`, `direction`, `pinned`, `starred`, `reaction`, `quality_score`, `meta` — parallel model to `messages` |
| 12 | `conversation_events` | Immutable inbox audit stream (`type`, `payload`, `actor_type`) |
| 13 | `conversation_notes` / `conversation_participants` | Internal notes; per-thread participant/assignee state |
| 14 | `routing_rules` | `conditions`/`actions` JSON, `stop_on_match`, `sort`, `fired_count` |
| 15 | `sla_policies` + `sla_breaches` | First-response/resolution targets, business-hours flags, pause-on-customer; breach records |
| 16 | `csat_responses` | Per-conversation rating + comment + agent attribution |
| 17 | `saved_replies` / `keyword_replies` / `keyword_reply_contents` | Canned responses; keyword→flow/reply routing with `matching_method`, `fuzzy_similarity`, `cooldown`, `timeout` |
| 18 | `broadcasts` + `broadcast_contacts` | Template blast header + per-recipient delivery state (`error_message` encrypted) |
| 19 | `wpcampaigns` + `wp_campaign_contacts` | WhatsApp campaign with A/B variants, counters, `node_schedule_id` |
| 20 | `drip_campaigns` / `drip_campaign_steps` / `drip_subscribers` | Sequence definitions and enrollment state |
| 21 | `campaign_followups` + `campaign_followup_runs` | Event-triggered follow-up actions with `delay_minutes`, `condition_json` |
| 22 | `scheduled_messages` + `scheduled_message_contacts` | Recurrence engine (`once/recurring`, `repeat_interval`, `days_of_week`, `next_run_at`) and recipient expansion |
| 23 | `flows` | Flow graph (`flow_data` encrypted JSON), `is_published`, `category` |
| 24 | `flow_subscribers` / `flow_parked_sessions` / `flow_delay_resumes` / `flow_retry_logs` | Runtime state machine for the flow engine |
| 25 | `wa_templates` | Template source of truth: body/header/footer, `buttons`/`carousel_data`/`variable_map` (encrypted JSON), `meta_category`, `status`, `rejection_reason` |
| 26 | `wa_provider_configs` | **Per-workspace single transport row** (`provider`: waba/baileys/twilio, `status`, `credentials_json` encrypted, `meta_json`, `phone_number`) — unique on `workspace_id` |
| 27 | `devices` | Unofficial-engine device registry: `device_name`, `phone_number`, `region`, `active`, `sent_24h`, `failed_24h`, `warmer_config` |
| 28 | `waba_groups` / `wa_groups` / `wa_group_members` | WhatsApp group sync and membership |
| 29 | `wa_calls` + `wa_call_events` + `wa_call_permissions` | Calling API state, event log, per-number permission grants |
| 30 | `pipelines` / `pipeline_stages` / `deals` | CRM pipeline definitions; deals carry `value_minor` + `currency` + `source` |
| 31 | `deal_activities` / `tasks` / `projects` / `companies` | CRM activity and work tracking |
| 32 | `lead_scoring_rules` / `lead_score_events` / `leads` | Scoring config, score history, and scraped/imported leads (`phone_e164`, `raw` JSON, unique `workspace+source+external_id`) |
| 33 | `inbox_messages`-adjacent: `inbox_notifications` / `agent_statuses` | Notification fan-out; agent presence/availability |
| 34 | `orders` / `payments` / `subscriptions` | Platform billing: package purchase (`base_amount_usd`, `exchange_rate`, `gateway_payload`), payment attempts, subscription state (`gateway_subscription_id`, `current_period_end`, `renewals_count`) |
| 35 | `packages` / `package_features` / `plan_usage` | Plan catalogue including ~30 limit columns and ~20 boolean feature gates; metered usage per `metric+period` |
| 36 | `wallet_transactions` / `message_rates` / `message_charges` | Double-entry-ish credit ledger (signed `amount`, `balance_after`, `source`), pricing matrix by country+category, per-message charge log |
| 37 | `invoices` / `invoice_items` / `invoice_number_sequences` / `invoice_settings` | Invoice doc with series/seq numbering, minor-unit totals, `public_token`, PDF hash, WhatsApp delivery status |
| 38 | `wa_storefronts` / `wa_products` / `wa_product_variants` / `wa_orders` / `wa_order_items` | Storefront config (custom domain, theme), catalogue with Meta retailer sync, orders |
| 39 | `appointments` / `booking_types` / `booking_availability_rules` / `slot_reservations` | Scheduling: duration/buffer/notice/capacity, availability windows, slot locking |
| 40 | `webhooks` / `outbound_webhooks` / `webhook_deliveries` / `incoming_webhooks` / `incoming_webhook_events` | Outbound subscription + signed delivery log; inbound automation ingress and dedupe |
| 41 | `audit_logs` / `security_audit_log` | `layer`, `workspace_id`, `actor_user_id`, `action`, `subject_type/id`, `payload`, `ip`, `user_agent` — platform-wide audit trail |
| 42 | `api_keys` / `personal_access_tokens` / `extension_api_tokens` | Hashed API keys (`key_hash`, `prefix`, `scopes`, `expires_at`, `revoked_at`), Sanctum tokens, extension tokens |

### 4.2 Relationships (derived from column semantics)

```
users 1─n workspaces (owner_user_id)
users n─n workspaces (workspace_user.role)
workspaces 1─1 wa_provider_configs
workspaces 1─n contacts / deals / pipelines / flows / broadcasts / invoices / wa_products / appointments
users 1─n devices 1─n conversations 1─n messages
conversations 1─n conversation_events / notes / participants
contacts 1─n flow_subscribers n─1 flows
packages 1─n subscriptions n─1 workspaces
workspaces 1─n wallet_transactions (ledger) ──> message_charges / invoices
deals n─1 pipelines 1─n pipeline_stages
wa_orders 1─n wa_order_items ;  wa_orders 1─n invoices (source='own')
booking_types 1─n booking_availability_rules ;  appointments n─1 contacts
```

### 4.3 Schema-level patterns and problems

1. **No foreign keys in most tables.** Most relations are index-only (`unsignedBigInteger(...)->index()`); cascading integrity is enforced in application code. Counter-example: `wa_provider_configs`, `wa_products`, `wallet_transactions` do declare FKs.
2. **Heavy use of JSON/encrypted-JSON for structured data.** `flows.flow_data`, `wa_templates.buttons/carousel_data/variable_map`, `routing_rules.conditions/actions`, `contacts.custom_attributes`, `wa_storefronts.settings_json`, `wa_merchant_gateways.credentials`. Consequence: no queryability, no validation at the DB layer.
3. **Encryption is applied broadly** — 160 `'encrypted'` cast declarations across `app\Models\*.php`. This is a genuine strength (PII, tokens, credentials at rest), but it makes SQL-side search impossible for those columns.
4. **Money is inconsistently typed**: `decimal(12,2)` (`packages.plan_amount`, `orders.amount`), `bigInteger` minor units (`deals.value_minor`, `wa_products.price_minor`, `invoices.*_minor`), and `bigInteger` credits (`wallet_transactions.amount`). A rewrite must standardise on minor units + currency exponent.
5. **Denormalised counters everywhere**: `broadcasts.success_count/fail_count`, `wpcampaigns.sent_count/clicked_count`, `webhooks.success_count/failure_count`, `routing_rules.fired_count`. No event-sourced reconciliation.
6. **Per-channel table multiplication**: `facebook_*`, `line_*`, `telegram_*`, `threads_*`, `tiktok_*`, `viber_*`, `wechat_*`, `x_*`, `linkedin_*` each re-implement "account + broadcast + recipients + flow session + reply rule + scheduled post" — roughly **45 tables** that would collapse into 6 in a normalised design.
7. **Duplicate messaging models**: `messages` vs `inbox_messages` (+ `contact_messages`, `team_chat_messages`, `email_campaign_recipients`), unified only at read time by `UnifiedMessageStream`.
8. **Oversized tables**: `packages` has 40+ columns (about 30 limits and 20 feature booleans), making plan changes a schema-risky operation instead of a config row.
9. **Dead or superseded tables** exist and are only documented in code comments (e.g. `bsp_rate_cards`, `bsp_wallet_ledger`, `bsp_topup_packages` — `routes\bsp.php` states rate cards redirect to core wallet rules and "there is no separate BSP wallet").

---

## 5. Authentication and authorization model

### 5.1 Authentication (four mechanisms, four surfaces)

| Surface | Mechanism | Evidence |
|---|---|---|
| Web app | Session guard `web` (Eloquent provider), remember-me | `config\auth.php` (default guard `web`) |
| Mobile app API | Laravel Sanctum tokens (`auth:sanctum`) + custom `app.workspace` resolution middleware; OTP login | `routes\app.php` (`auth:sanctum`, `app.workspace`), `user_otps`, `AuthController` |
| Public developer API v1 | Workspace API keys, `Authorization: Bearer wsk_...`, hashed at rest with `prefix` + `scopes`; rate limited per plan | `routes\api_v1.php`, `AuthenticateApiKey`, `ApiPlanRateLimit` middleware, `api_keys` table |
| Node bridge / machine-to-machine | Shared token header (`X-Node-Token` / `X-Workspace-Token`) or Meta HMAC; **explicitly session-free** | `routes\api.php` header comment, `bootstrap\app.php` (api group excludes `StartSession`) |

Two-factor: `Force2FA` middleware, `TwoFactorController` (`/2fa/enable|send|verify|disable` in `routes\app.php`), challenge flow in `routes\web.php`, OTP storage in `user_otps`.

Session hardening: `SessionTimeout` middleware, `LimitConcurrentSessions`, `EnsureUserActive`, configurable `SESSION_LIFETIME`, `SESSION_ENCRYPT`, and `encryptCookies` exceptions in `bootstrap\app.php`.

### 5.2 Authorization (layered, partly duplicated)

| Layer | Implementation | Where used |
|---|---|---|
| Platform role | `EnsurePlatformRole` + `User::isPlatformAdmin()`; accepts Spatie `Super Admin`/`Admin` **or** legacy checks | `admin` route group (`web + auth + admin + ip.allowlist`), `App\Http\Middleware\EnsureWorkspaceRole` comment |
| Admin network restriction | `IPAllowlist` middleware | `routes\admin.php` group |
| Workspace role | `EnsureWorkspaceRole` reading `workspace_user.role`, driven by route middleware strings `workspace.role:admin` / `workspace.role:manager` | `routes\web.php` (42 `role` occurrences; e.g. broadcasts/`plan:access_ctwa`/flows/devices/store under `admin`; dashboard/chat/templates/`subscription.cancel` under `manager`) |
| Workspace membership | `EnsureWorkspaceMembership` | Workspace-scoped UI groups |
| Plan/trial entitlement | `EnforcePlanFeature` (+`plan:*` route params like `plan:access_telegram`, `plan:access_ctwa`, `plan:access_waba_calling`), `EnsureTrialActive`, `ReconcileSubscription`, `EnforceFeatureAccess` | `bootstrap\app.php` `web` group + route params |
| Spatie permissions | `spatie/laravel-permission` installed, tables migrated (`create_permission_tables`), `HasRoles` on `User`; **but zero `permission:` route middleware usages** | `routes\*.php` search: 0 hits for `permission:`; 0 for `role:` Spatie-style |
| Row-level tenancy | Model local scopes (`scopeForUser` / `scopeForWorkspace`) that fall back to `whereRaw('1=0')` when no tenant context | 45 `whereRaw` hits, mostly this safe pattern (e.g. `app\Models\Contact.php:116`, `Broadcast.php:198`, `Device.php:147`) |
| Broadcast channel auth | Callback checks owner / pivot / platform admin before authorising private channel | `routes\channels.php` |
| Impersonation | Admin session with recorded reason/IP, banner middleware | `impersonation_sessions`, `ImpersonationBanner` |
| Audit | `audit_logs` (all layers) + `security_audit_log` (auth events) + `conversation_events` | tables + `AuditLogger` |

**Assessment:** the authz model is *layered and defensible* (defence in depth: role middleware + plan gates + row scoping + broadcast auth). Its weakness is **inconsistency**: three parallel role concepts (Spatie roles, `workspace_user.role`, legacy `isPlatformAdmin` heuristics) and no policy classes on most models (only 3 `Policies` files for 247 models), so per-record authorization is mostly re-implemented inside controllers.

---

## 6. WhatsApp integration approach

The product deliberately supports **three transports behind one configuration row**, which is the most important architectural fact for Phase 1.

### 6.1 Official Cloud API (Meta Graph)

| Aspect | Finding | Evidence |
|---|---|---|
| Client | Single Graph wrapper; base `https://graph.facebook.com/{version}`; version default `v23.0` from `SystemSetting::get('waba_graph_api_version','v23.0')`, with `v19.0` also appearing in code | `app\Services\Waba\WabaCloudClient.php` |
| Credential source | `creds_access_token`; `phone_number_id` / `waba_id` from `meta_json` or creds; instance resolved via `WAProviderConfig::forWorkspace($workspaceId, ENGINE_WABA, STATUS_CONNECTED)` | same |
| Messaging endpoints used | `POST /{phoneId}/messages` (text/template/media/interactive, `status=read`, `typing_indicator`), `/{waba_id}?fields=analytics`, `/whatsapp_business_profile`, `/conversational_automation`, QR-code endpoints, pin/unpin | same |
| Template lifecycle | `TemplateClient` (HTTP wrapper for `/{WABA_ID}/message_templates`), `TemplatePayloadBuilder` (standard/media/carousel 2–10 cards/auth with OTP buttons), `TemplateLinter` (pre-submit validation), `TemplateImporter`, `TemplateSender`, `TemplateSyncSweeper` (status sync) | `app\Services\Waba\*`, `app\Console\Commands\SyncWabaTemplateClicks.php` |
| Supporting services | `WabaBlockClient`, `WabaMediaFetcher`, `WabaNumberRegistrar`, `WhatsAppPayService`, `GroupClient`, `LinkTracker`, `MetaGraphClient` (shared graph helper with cache-key hashing) | `app\Services\Waba\*`, `app\Services\Meta\MetaGraphClient.php` |
| Webhook verification | `GET /webhooks/whatsapp/inbound`: compares `hub.mode` / `hub.verify_token` against `SystemSetting::get('waba_webhook_verify_token')` using `hash_equals`, returns `hub.challenge` | `app\Http\Controllers\WaWebhookController.php::verify()` |
| Webhook authenticity | `receiveMeta()` validates `X-Hub-Signature-256` against `waba_app_secret`, preferring the **encrypted value stored in settings** over `env('META_APP_SECRET')` | same |
| Payload discrimination | Inbound POST is routed by **payload shape**, not by per-provider route: JSON → `receiveMeta`, form-encoded → `receiveTwilio` | same |

### 6.2 Unofficial engine (Baileys, WhatsApp Web multi-device)

| Aspect | Finding | Evidence |
|---|---|---|
| Runtime | Separate Express service (`node\index.js`) importing `BaileysClientManager` from `node\classes\BaileysClientManager.js` (130 KB single class) | `node\index.js` lines 1–15 |
| Library | `baileys` pinned to `github:WhiskeySockets/Baileys`, plus `@itsukichan/baileys` in the same tree | `node\package.json` |
| Session storage | Filesystem session directory `node\baileys_auth` (creds per device) — no encryption-at-rest evidence | `node\baileys_auth` |
| Device model | Laravel `devices` rows (name, number, region, `active`, 24h counters, `warmer_config`) mirrored to node clients | `devices` table, `DevicesController` (223 KB) |
| Egress | Per-device SOCKS/HTTPS proxy agents | `node\package.json` (`socks-proxy-agent`, `https-proxy-agent`) |
| Bridge auth | Laravel→Node and Node→Laravel over HTTP with shared token; Laravel's `api` group is session-free to avoid session-lock stalls on the hot path | `routes\api.php` header comment, `NODE_WEBHOOK_TOKEN` in `.env` |
| Broadcast/flow on this engine | `node\controllers\{broadcastController,campaignController,scheduleController,clientController,groupController,messageController}.js` + `node\services\{broadcastService,campaignService,scheduleService}.js` | `node\controllers`, `node\services` |
| Chrome extension assist | MV3 extension declared as "Bulk Sender & Contact Scraper for WhatsApp Web" with `host_permissions: ["<all_urls>"]` and `content_scripts` injected into WhatsApp Web | `extension\manifest.json`, `extension\content.js` (84 KB) |

### 6.3 Third transport: Twilio

`WaWebhookController::receive()` form-encoded branch delegates to `receiveTwilio()`; `wa_provider_configs.provider` enumerates `waba | baileys | twilio`. Messages dispatched through `app\Services\InboxDispatcher.php` branch on `WaProvider` enum (`app\Enums\WaProvider.php`).

### 6.4 Outbound dispatch path (observed)

`InboxDispatcher::send()` handles inbox bubbles only (send / reaction / pin / star) and explicitly **does not** handle bulk or scheduled sends (per its own docblock); bulk paths live in `BroadcastsController`, `WaCampaignsController`, `ScheduledController`, and — on the Baileys engine — in the Node services. There is a platform-wide "emergency halt" gate consulted at the top of `InboxDispatcher::send()`, indicating an operational kill-switch requirement (worth preserving as a first-class feature).

### 6.5 Assessment

- **Strength:** proper Meta webhook verification with `hash_equals` + HMAC, encrypted credential storage, per-workspace provider row, template linting before submission, template status sync, click tracking. This is above the quality of most "WhatsApp SaaS" codebases.
- **Risk:** shipping the unofficial engine as a first-class transport means (a) Meta Terms-of-Service exposure, (b) account-ban risk transferred to tenants, (c) an unencrypted on-disk session store, (d) a 130 KB single-class bridge that is effectively unauditable.
- **Gap:** webhook handling has **no visible replay/idempotency guard at the entry point** despite an `incoming_webhook_events` table existing (dedupe is used for the *automation ingress*, not clearly for Meta delivery IDs). Meta retries deliveries; without a stored `message.id` uniqueness constraint this produces duplicate conversations.

---

## 7. Automation / chatbot engine mechanics

### 7.1 Flow definition and storage

A flow is a JSON graph `{flowNodes, flowEdges}` persisted **encrypted** in `flows.flow_data`, with an optional JSON mirror on disk (`flow_file_path`, `uploads/flows/flow_{id}.json`), plus `is_published`/`published_at` (draft vs live) and a business `category` (welcome / cart / post-purchase / re-engagement / event / lead). Node editing is exposed through `FlowsController` (145 KB) and `FlowNodeActionsController` (120 KB).

### 7.2 Execution model — dual runtime

| Stage | Implementation |
|---|---|
| Trigger | Keyword match (`keyword_replies` with `matching_method`, `fuzzy_similarity`), inbound message hook (`WaWebhookController` → services), commerce events (`WaOrderPaid` → `SendCommerceEventJob`), campaign enrollment (`drip_*`, `sdr_enrollments`), or manual enrollment |
| Enrollment | `app\Services\Flow\FlowEnrollmentService::enroll()` — validates contact/workspace, `firstOrCreate` on (`flow_id`,`contact_id`), relaunches only when new/failed/forced, and **suppresses launch** if the workspace has delegated replies to Meta's business agent (`Workspace::suppressesOurAutoReply()`, `ai_responder_mode`) |
| Node execution | Node-side runtime: `node\services\flowService.js` (generic) + per-channel `*FlowService.js` (instagram, facebook, telegram, tiktok, line, wechat, viber, webchat, email) and `flowMatch.js` for branch selection |
| Long waits | `flow_delay_resumes` + `FlowDelayResumeService`/`FlowDelayResumeSweeper`; conversation can be *parked* (`flow_parked_sessions`) so an operator can take over and the flow resumes later |
| Failure handling | `FlowRetryService` + `flow_retry_logs`; `FlowsCleanOrphansCommand` for housekeeping |
| Custom logic | "Code" node executed in a JS sandbox: `node\services\codeSandbox.js` runs user code in a `worker_threads` worker under Node's `vm` with a heap cap and wall-clock timeout; **`vm` is not a security boundary** (the file's own header states the built-in `vm` is the default engine and `isolated-vm` is optional/hardened) |
| Commerce branching | `FlowSessionResolver`, `CommerceEventNotifier`, `FlowsCommerceController` allow order/cart state to drive branches |

### 7.3 Keyword / auto-reply engine

`keyword_replies` supports `reply_type`, `cooldown` (anti-spam), `timeout`, and a device scope; content variants live in `keyword_reply_contents` with per-language rows (`BackfillKeywordTranslations` command). Dispatch is centralised in `KeywordReplyDispatcher`, guarded by `AutoReplyGuard` (prevents duplicate replies to the same inbound message and honours human takeover) and evaluated by `AutoResponderEvaluator`. `auto_reply_lookups` provides a fast lookup index.

### 7.4 Other automation engines

- **Drip sequences** — `drip_campaigns` (trigger type/value, `flow_id`) → `drip_campaign_steps` → `drip_subscribers`; runner: `app\Services\Drip\DripRunner::drain(200)`.
- **Campaign follow-ups** — declarative rows (`trigger_event`, `delay_minutes`, `condition_json`, `action_type`, `action_ref_id`, `action_payload_json`), executed by `CampaignFollowupSweeper`.
- **SDR cadences** — `SdrOrchestrator` over `sdr_campaigns`/`sdr_enrollments`.
- **Scheduled messages** — a full recurrence engine on `scheduled_messages` (`schedule_type`, `repeat_interval`, `repeat_every`, `days_of_week`, `end_date`, `next_run_at`), executed by `ScheduledMessageSweeper`.
- **Inbound automation ingress** — external systems call in via `incoming_webhooks`; each delivery is recorded in `incoming_webhook_events`; actions dispatched via `WebhookService` (40+ named events).

### 7.5 Scheduler design (critical finding)

`routes\console.php` documents an explicit policy:

> "Project policy: NO `php artisan schedule:run` dependency. Every periodic job runs INLINE on an existing AJAX-poll endpoint instead."

Consequences encoded in that file: `inbox:escalate`, `inbox:wake-snoozed`, `support:sla-scan` are swept by `TeamInboxController::queue()` roughly every 5 seconds *only while an operator polls*; WABA template status refreshes on `TemplatesController::refresh()` page loads; Meta lead backfill runs on page load with a 10-minute cache gate. A cron path exists only behind an opt-in toggle (`App\Support\Scaling::enabled()`, `scaling_mode=node` default), where a single `everyMinute` `Schedule::call` drains flow delays, campaign schedules, follow-ups, broadcasts, drip, email poll and plan-expiry reminders.

**Implication:** automation liveness is coupled to UI traffic. A workspace with no active operator receives no sweeps — which is fatal for a revenue-automation product (delayed flows, delayed follow-ups, stale template statuses).

---

## 8. AI integration points and providers

### 8.1 Provider abstraction

`app\Services\AiAgentService.php` defines `OAI_BASE`, a map of **18 OpenAI-compatible base URLs** used with a single `Illuminate\Support\Facades\Http` client:

`openai`, `openrouter`, `deepseek`, `xai`, `perplexity`, `groq`, `together`, `fireworks`, `qwen` (DashScope compatible-mode), `moonshot`, `zai`, `cohere`, `nvidia`, `llama`, `huggingface` (router), `baidu` (Qianfan v2), `ai21`.

Key resolution is layered: `AiKeyResolver` picks a workspace BYOK key from `ai_provider_keys` (unique per `workspace_id+provider`, stored in a `text` column) and falls back to a platform key in `admin_ai_keys`. Metering: `AiTokenMeter` → `ai_token_usage` → plan enforcement via `PlanLimitGuard`; `WalletService`/`MessageBillingService` charge credits for AI-generated outbound messages.

### 8.2 Where AI is wired into the product

| Integration point | Service / controller | Data |
|---|---|---|
| Auto-reply agent on inbound messages | `AiAgentService` (1,603 lines) driven by `ai_agents` (`provider`, `model`, `system_prompt`, `tone`, `auto_respond`, `max_tokens`, `temperature`) | `ai_agents`, `ai_token_usage` |
| Chat assistants / reply suggestions | `app\Services\AiChat\*` (3), `AiChatAssistantController`, `AiHelpersController` | `ai_chat_assistants` |
| CRM action execution ("AI CRM") | `app\Services\AiCrm\*` (3), `AiCrmController` | `ai_crm_actions` |
| Knowledge ingestion for the AI | `app\Services\AiTraining\*`, `AiTrainingController` | `ai_training_sources` |
| Support bot (RAG) | `SupportBotService` + `Retriever` + `SourceIngestor` + `AiAnswerer` + `LocalAnswerer` + `WebFallback` | `support_bot_sources`, `support_bot_chunks`, `support_bot_logs` |
| Voice replies / AI calls | `Voice\AiVoiceReplyService`, `VoiceDriverFactory`, `WaCalling\AiFallback`, `AiCallAssistantController` | `ai_voice_usage_daily`, `ai_call_assistants`, `ai_call_logs` |
| Translation | `app\Services\Translation\Translator` + `TranslationProviderManager` (driver per provider, cached by md5 of text) | `translation_providers`, `translation_usage` |
| Social content composition | `SocialComposerAiController`, `app\Services\Social\*` | — |
| Ad generation / management | `app\Services\OpenAiAds\*` | `openai_ads_*` tables |

### 8.3 Retrieval implementation (important for the rewrite)

`app\Services\SupportBot\Retriever.php` is **not** vector-based. It issues a MySQL `FULLTEXT` match with a `LIKE` fallback, then re-scores rows in PHP using concept/synonym groups (e.g. `step|guide|tutorial`, `install|setup|deploy|connect`), IDF weighting, a coordination factor, and a verbatim-phrase boost; stop-words are stripped. Chunking is character-based (`SourceIngestor`: `MaxChars=1200`, `MinChars=40`, disk `local`, dir `support-bot`, allowed `txt, md, markdown, text, csv, log, html, htm, pdf, docx`). Search for `embeddings|cosine|vector` across `app\Services\SupportBot\*.php` returns **no hits** — confirming keyword retrieval only.

### 8.4 Assessment

- **Strength:** genuine multi-provider OpenAI-compatible abstraction with BYOK + platform fallback, per-workspace agents, token metering tied to billing, and AI wired into inbox/voice/translation rather than bolted on as a sidebar.
- **Weakness:** retrieval quality is bounded by MySQL FULLTEXT + hand-tuned synonyms; no embeddings, no reranking, no citations, no eval harness. RAG quality will not scale past small knowledge bases, and it is not portable to Postgres/pgvector without a rewrite.
- **Weakness:** `ai_provider_keys.api_key` is declared `text` in the migration (not `->encrypted` at the column level); whether the model casts it to `encrypted` is *not verified* — must be re-checked before trusting the at-rest claim.

---

## 9. Security observations and risks

Severity is my assessment based on static evidence, not on a penetration test.

| # | Severity | Finding | Evidence |
|---|---|---|---|
| 1 | **High** | `.env` is shipped inside the distributed source tree | `_reference\WaDesk\.env` (key names enumerated in §1.5) |
| 2 | **High** | Encrypted licence token file shipped with the package | `config\license.json` (280 bytes); `config\license.php` explains the token is decrypted on demand by `App\Support\Licence::token()` |
| 3 | **High** | Browser extension with `<all_urls>` host permission that scrapes WhatsApp Web contacts and bulk-sends from the user's browser session | `extension\manifest.json` ("Bulk Sender & Contact Scraper for WhatsApp Web", `host_permissions: ["<all_urls>"]`), `extension\content.js` (84 KB) |
| 4 | **High** | Unofficial WhatsApp automation (`Baileys`) as a supported transport, plus two forks of the library in one tree and a Chrome-side bulk sender — direct ToS violation and account-ban exposure for tenants | `node\package.json`, `node\classes\BaileysClientManager.js`, `devices` table |
| 5 | **High** | Node bridge CORS defaults to allowing **all origins** when `ALLOWED_ORIGINS` is unset or `*` (the source comment states this explicitly and also permits browser-extension origins and localhost) | `node\index.js` header comment |
| 6 | **Medium-High** | Flow "Code" node executes tenant-supplied JavaScript. Default engine is Node's `vm`, which is **not** a security boundary; hardening depends on the optional `isolated-vm` package being installed | `node\services\codeSandbox.js` (own header: "Default engine = Node's BUILT-IN vm … If isolated-vm happens to be installed") |
| 7 | **Medium-High** | Baileys session credentials persisted as plaintext files on disk | `node\baileys_auth` |
| 8 | **Medium** | Meta webhook entry point shows signature verification but no visible idempotency/replay store keyed on Meta `message.id` / delivery ID, despite retries being standard behaviour | `WaWebhookController::receiveMeta()`; `incoming_webhook_events` exists but is used for automation ingress |
| 9 | **Medium** | Three parallel authorization concepts (Spatie roles, `workspace_user.role`, legacy `isPlatformAdmin()` heuristics), and only 3 policy classes for 247 models → per-record authorization is controller-local and easy to omit on new endpoints | `User.php`, `EnsureWorkspaceRole.php`, `app\Policies` (3 files) |
| 10 | **Medium** | Tenant scoping is opt-in per model (`scopeForUser` / `scopeForWorkspace`); pre-multi-tenant tables are `user_id`-only, so any query that bypasses the scope leaks across tenants | `app\Models\Contact.php:116`, `Device.php:147`, `Broadcast.php:198`; §4 tenancy analysis |
| 11 | **Medium** | Admin surface includes `LogViewerController`, `HealthController`, `ScalingSettingsController`, `UpdateController` — log browsing and in-app code updates from a web UI widen blast radius if an admin account is compromised | `app\Http\Controllers\Admin\*`, `routes\admin.php` |
| 12 | **Medium** | Shell invocation present in the message pipeline (media probing) using `@exec()` with `escapeshellarg` on one path | `app\Services\InboxDispatcher.php:1991`, `:2027` |
| 13 | **Low-Medium** | Many legacy controllers/actions remain reachable; only a subset carry `throttle:` limits (e.g. `throttle:120,1` on Telegram bridge/QR routes) | `routes\*.php` |
| 14 | **Low** | `md5()` used for cache/ dedupe keys (13 occurrences) — not for password hashing, so acceptable, but signals legacy habits | `Translator.php:51`, `MetaGraphClient.php:1758`, `fc_helpers.php:998` |
| 15 | **Positive** | 160 `'encrypted'` casts — credentials, tokens, PII blobs encrypted at rest | `app\Models\*.php` |
| 16 | **Positive** | API keys stored hashed with `prefix`/`scopes`/`expires_at`/`revoked_at`; Sanctum tokens separate | `api_keys` table |
| 17 | **Positive** | Meta verify-token comparison uses `hash_equals`; HMAC verification prefers the DB-stored encrypted secret over `env` | `WaWebhookController::verify()`, `receiveMeta()` |
| 18 | **Positive** | Admin IP allowlist, session timeout, concurrent-session limit, forced 2FA, impersonation auditing, layered audit logs | `bootstrap\app.php`, `audit_logs`, `security_audit_log`, `impersonation_sessions` |
| 19 | **Positive** | Row-level safety pattern `whereRaw('1=0')` when tenant context is missing (fail-closed) appears across 45 query builders | `app\Models\*.php` |
| 20 | **Positive** | Machine-to-machine API group deliberately excludes session + CSRF to avoid session-lock contention (defensible design, documented in code) | `routes\api.php` header comment |

---

## 10. Technical debt and outdated patterns

| # | Debt | Quantified evidence | Why it matters for NexoraFlow |
|---|---|---|---|
| 1 | **God classes** | `WaCampaignsController.php` 364 KB, `TeamInboxController.php` 335 KB, `AdminPagesController.php` 257 KB, `DevicesController.php` 223 KB, `WaWebhookController.php` 218 KB, `FlowsController.php` 145 KB, `AutoReplyController.php` 135 KB, `InboxDispatcher.php` 121 KB, `BaileysClientManager.js` 130 KB | Untestable, unmergeable, and the source of most regression risk |
| 2 | **No scheduler; polling-coupled automation** | `routes\console.php` states the policy explicitly; only an opt-in `Scaling` path uses cron | Revenue automation must not depend on an operator keeping a tab open |
| 3 | **Schema churn** | 452 migrations for 272 tables; future-dated filenames up to `2026_10_21`; tables merged then superseded (`merge_drip_into_flows`) | Fresh-install migration time, unclear canonical schema |
| 4 | **Split tenancy** | Half the core tables are `user_id`-scoped, half `workspace_id`-scoped | Every cross-tenant query is a potential leak; blocks clean multi-tenant rewrite |
| 5 | **Duplicate message models** | `messages`, `inbox_messages`, `contact_messages`, plus 7 sources aggregated by `UnifiedMessageStream` | Reporting, search and AI context all need bespoke unions |
| 6 | **Per-channel duplication** | ~45 channel tables across 9 social channels re-implementing the same 6 concepts | Any new channel costs 5 tables + 1 route file + 1 service + N controllers |
| 7 | **Front-end era mixing** | Blade + React 18 islands + jQuery-era libs (`tom-select`, `driver.js`) + Tailwind 4 | Inconsistent UX and duplicated state; hard to build a design system |
| 8 | **Two runtimes for business logic** | Broadcast/flow/schedule logic exists in **both** PHP and Node (`node\services\broadcastService.js`, `campaignService.js`, `scheduleService.js` vs PHP `BroadcastSweeper`, `CampaignScheduleSweeper`, `ScheduledMessageSweeper`) | Duplicate business rules that silently drift |
| 9 | **Dependency risk** | `baileys` from a GitHub branch, `@itsukichan/baileys`, Express 5, Tailwind 4, `teleproto` | No reproducible builds; upstream breakage |
| 10 | **Packaging/vendor coupling** | `laravel/laravel` package name, Envato/CodeCanyon licence in `config\license.php` + `license.json`, `addon\` leftovers | Not a SaaS-native repo; licence checks leak into runtime |
| 11 | **Test poverty** | 19 PHP test files vs 285 controllers / 331 services / 272 tables | No safety net for the rewrite or for the legacy migration |
| 12 | **Inconsistent money types** | `decimal(12,2)` vs `bigInteger` minor units vs credit integers | Rounding and FX bugs; ledger cannot be reconciled reliably |
| 13 | **Wide plan table** | `packages` has ~30 limit columns + ~20 feature booleans | Every pricing experiment is a migration |
| 14 | **Encrypted columns block search** | 160 encrypted casts | Reporting and AI retrieval cannot query those fields |
| 15 | **Encoding damage in source** | Mojibake in docblocks (e.g. `WebhookService.php`: "WaDesk â€”", `config\license.php`: "â€œconfig:cacheâ€") | Suggests non-UTF8 round-trips in the distribution pipeline; also affects translated strings |
| 16 | **Error/ops surface inside product** | `LogViewerController`, `HealthController`, `UpdateController` in admin | Ops concerns mixed into the tenant-facing monolith |
| 17 | **Enum/adapter inconsistency** | `WaProvider` enum exists, but provider strings are also stored raw (`'waba'|'baileys'|'twilio'`) and `platform` uses single letters (`W`/`WB`/`T`) | Magic strings scattered across services |
| 18 | **Polling-based UI freshness** | Inbox queue, template status, lead sweep all gate on page loads (per `routes\console.php`) | Latency and load characteristics do not scale with usage |

---

## 11. Reusable feature ideas vs features to drop

### 11.1 Reuse (concept, not code)

| Idea | Why it is worth rebuilding | Legacy evidence to study |
|---|---|---|
| Unified inbox with routing rules + SLA + CSAT | Complete "human layer" model: assignment, first-response SLA, quality scores, round-robin routing | `routing_rules`, `sla_policies`, `csat_responses`, `app\Services\Inbox\*` |
| Flow engine with **parked sessions** | Correct answer to "human takeover mid-automation"; most competitors lose the automation state | `flow_parked_sessions`, `FlowEnrollmentService`, `FlowDelayResumeService` |
| Template **linter before submit** | Prevents Meta rejections (a real cost) | `app\Services\Waba\TemplateLinter.php` |
| Per-country / per-category **message pricing matrix** + credit ledger | Enables margin control and transparent billing (crucial for BSP/reseller) | `message_rates`, `message_charges`, `wallet_transactions` |
| Plan gates as middleware + usage metering table | Clean separation of entitlement from feature code | `plan`/`trial` middleware, `plan_usage`, `config\plan_gates.php` |
| Invoice series/sequence + PDF + WhatsApp delivery + public token | Already a complete, real-world AR workflow | `invoices`, `invoice_number_sequences`, `app\Services\Invoice\*` |
| Keyword replies with fuzzy match + cooldown | Cheap, high-value automation layer that survives without AI | `keyword_replies` (`matching_method`, `fuzzy_similarity`, `cooldown`) |
| Commerce event → automation bridge | Order-paid/cart events feeding flows is the core of "revenue automation" | `CommerceEventNotifier`, `WaOrderPaid`, `SendCommerceEventJob` |
| Operational kill-switch on outbound sends | Prevents catastrophic mis-sends | platform halt gate in `InboxDispatcher::send()` |
| Platform-wide audit log with layer + subject | Forensics and enterprise readiness | `audit_logs`, `security_audit_log`, `conversation_events` |
| Storefront + Meta catalogue sync with `meta_retailer_id` | Turns chat into a sales channel with real product feeds | `wa_products`, `wa_catalogs`, `WAProviderConfig.meta_json` |
| Booking availability model (buffers, notice, capacity, overrides) | Correct and non-trivial scheduling semantics | `booking_types`, `booking_availability_rules`, `slot_reservations` |
| Agent activity + presence tracking | Needed for seat-based pricing and SLA fairness | `agent_statuses`, `RecordAgentActivity` |

### 11.2 Drop

| Feature / approach | Reason |
|---|---|
| Baileys unofficial engine and the Chrome "bulk sender & scraper" extension | Meta ToS violation, tenant ban risk, plaintext session files, unauditable 130 KB class — the single biggest liability in the product |
| Number "warmer" (`warmer_daily_sends`, `warmer_config`) | Exists to age unofficial numbers; meaningless (and suspicious) on the official Cloud API |
| Per-channel duplicated tables/services | Replace with a channel-account + message + flow-session abstraction and adapters |
| Lead scraper (`LeadFinder` OSM/Google Places ingest) | GDPR/CCPA exposure (scraped business contacts) and Places API ToS constraints |
| 37 payment gateways on day one | Maintenance burden with near-zero revenue impact for a new SaaS; ship 2–3 then add |
| OpenAI Ads manager (`openai_ads_*`, 5 tables) | Speculative product surface, no clear buyer |
| Internal team chat (`team_chat_*`, 6 tables) | Off-domain; Slack/Teams integration is the cheaper answer |
| Public marketing CMS inside the app (`frontend_content`, `blog_posts`, `guidebook_articles`, `pricing_faqs`, `legal_pages`) | Belongs on a separate site, not in the product database |
| Envato/CodeCanyon licence machinery (`config\license.*`, `Support\Licence`) | Incompatible with a real SaaS; also a shipped-secret hazard |
| Polling-driven sweepers by default | Replace with a real scheduler + queue |
| Debug/ops UIs in the tenant app (`LogViewer`, `Update`, `ScalingSettings`) | Move to internal tooling with separate access control |
| Triple transport in one workspace row (`wa_provider_configs.provider`) | Keep official Cloud API only for NexoraFlow v1; legacy engines become a migration concern |

---

## 12. Capability comparison — existing vs new implementation

| Existing capability | New implementation | Improvement |
|---|---|---|
| Shared team inbox on two parallel message models (`messages` + `inbox_messages`), unified only at read time by `UnifiedMessageStream` | One canonical `messages` table with `channel_account_id`, `conversation_id`, `direction`, `provider_message_id` (unique), plus a materialised `conversation.last_message_at` / unread counters | Single source of truth, idempotent provider ingest, one query path for UI/reporting/AI |
| Webhook entry routed by payload shape inside a 218 KB controller | Provider-registry webhook gateway: one signed endpoint per provider, raw-body HMAC verification, `webhook_events` table with unique (`provider`,`event_id`) before dispatch to queue | Replay-safe, testable per provider, back-pressure via queue instead of request-time work |
| Automation liveness tied to an operator's browser polling (`routes\console.php` policy) | Real scheduler (Laravel `Schedule` on a worker dyno) + Redis/SQS queues + Horizon; per-flow delay jobs with `available_at` | Automation runs 24/7 independent of UI traffic; delays accurate to seconds |
| Flow graph stored as encrypted JSON, executed in Node with per-channel copies | Versioned flow definition (JSONB in Postgres), single execution service, step-level checkpoint table, idempotent node handlers, sandboxed expression evaluator instead of arbitrary JS | One runtime, resumable and observable executions, no dual implementation drift |
| Meta template handling spread across 6 services, status refreshed on page load | Template aggregate with state machine (`draft → submitted → approved/rejected/paused`), linting at save time, scheduled sync job, per-language variants in a child table | Rejections caught pre-submit, status always current, multi-language first-class |
| 37 ad-hoc payment gateway drivers behind one manager | 2–3 gateways behind a `PaymentProvider` interface with webhook verification + idempotency keys + reconciliation job; add-ons later | Fewer surfaces to secure, deterministic reconciliation, faster onboarding |
| Wallet ledger + per-country pricing + plan limits spread over 6 tables and middleware | Double-entry ledger (`ledger_entries` with debit/credit + `balance_after`), immutable pricing snapshot per message, entitlement service + cached policy | Auditable money movement, no drift, prices reproducible historically |
| Tenancy split (`user_id` on legacy tables, `workspace_id` on new ones) with opt-in model scopes | `tenant_id` (UUID) on every table, enforced by a global scope + Postgres RLS policy + CI test that asserts cross-tenant 404 | Tenant isolation becomes structural, not a per-developer habit |
| 9 channels × 5 duplicated tables (≈45 tables) | `channel_accounts` + `channel_capabilities` + adapter classes; channel-specific data in JSONB `settings` with schema validation | New channel = 1 adapter + 1 capability entry, not a table family |
| Support-bot retrieval via MySQL FULLTEXT + PHP synonym re-scoring | Postgres + pgvector embeddings, chunking with provenance, hybrid BM25+vector retrieval, citation-required answers, eval set in CI | Answer quality measurable and improvable; sources traceable |
| AI: 18 providers via raw HTTP with keys in `text` columns, metering bolted on | Provider gateway with typed adapters, keys in a secrets manager (or KMS-encrypted envelopes), per-tenant quota + cost ledger, streaming, retries/fallback chain | Cost control, no plaintext keys, deterministic failover |
| Unofficial Baileys engine + Chrome scraper for WhatsApp | Official Cloud API only, with a documented migration path (number re-registration, template re-approval, contact/consent import) | Zero ToS exposure, no plaintext session files, supportable SLA |
| Inbox SLA computed by `scan` commands swept on page poll | Event-sourced SLA: `conversation.sla_due_at` computed on state change, breach emitted by a scheduled job, escalation via queue | Real-time SLA, no missed breaches on idle workspaces |
| 19 test files for 285 controllers | Layered test strategy: adapter contract tests, domain unit tests, tenant-isolation tests, webhook replay tests, Playwright smoke on critical inbox/send paths | Regression safety for a rewrite and a live revenue product |
| Debug/ops tooling (log viewer, updater, health) inside the tenant admin | Separate internal ops service: OpenTelemetry traces, structured logs, feature flags, no log browsing in product | Smaller attack surface, better incident response |

---

## 13. Recommendations for a production-grade multi-tenant rewrite

### 13.1 Tenancy and data model

1. **PostgreSQL from day one.** The product's core value is queryable conversation data plus vector retrieval; MySQL FULLTEXT (legacy choice) cannot serve hybrid search or RLS.
2. **`tenant_id` UUID on every table, enforced twice:** a global Eloquent scope *and* a database RLS policy. Add a CI test that fakes a tenant header and asserts 404/empty for every endpoint. The legacy failure mode (half the tables `user_id`-only, §4.1) must be structurally impossible.
3. **One messaging model.** `channel_accounts` (per provider identity) → `conversations` (unique per account+contact) → `messages` (unique `provider_message_id` for idempotency). Kill the `messages` / `inbox_messages` split; migrate the 7 legacy sources into one table with a `legacy_source` marker.
4. **Channel adapters, not channel tables.** Define `ChannelAdapter` with capability flags (text/media/template/reaction/typing/read-receipt/calling) and keep provider-specific payloads in JSONB. Nine channels then cost nine adapters instead of ~45 tables.
5. **Money = minor units + exponent**, everywhere, with an immutable price snapshot on each billable event. Replace `plan`/`trial` middleware sprawl with an `EntitlementService` backed by a cache keyed on `tenant_id+plan_version`.
6. **Plan catalogue as data, not columns.** `plans` + `plan_limits(plan_id, metric, value)` + `plan_features(plan_id, feature_key, enabled)`; pricing experiments become inserts.

### 13.2 Runtime and messaging

7. **Official WhatsApp Cloud API only.** No Baileys, no browser scraping. Keep the legacy engine strictly as a read-only migration source.
8. **Queue-first architecture.** Redis (or SQS) + Horizon; outbound sends are jobs with idempotency keys, per-account rate limiters (token bucket in Redis), and dead-letter queues. The legacy "send inline in a webhook request" pattern must not be reproduced.
9. **Real scheduler.** `Schedule` on a dedicated worker container (or Temporal/Cloud Scheduler for flows). No dependency on UI polling.
10. **Webhook gateway.** Raw-body HMAC verification per provider, `webhook_events` unique on (`provider`,`external_event_id`), 200 OK immediately, all processing queued. This is mandatory for Meta retry storms and for replay safety.
11. **Flow execution as a durable state machine.** Persist `flow_run` + `flow_step_state` with checkpoints, so long delays, human takeover and retries are first-class. For custom logic, expose a **declarative expression language / sandboxed rules**, not raw JS: a `vm`-based executor is not a security boundary (legacy evidence: `node\services\codeSandbox.js`).

### 13.3 AI

12. **Provider gateway with typed adapters** (OpenAI-compatible first, then Bedrock/Vertex), keys in a secrets manager or KMS envelope-encrypted columns, per-tenant budgets, and a deterministic fallback chain. Meter every call at the gateway, not in feature code.
13. **RAG on pgvector** with hybrid retrieval, provenance in every chunk, mandatory citations in answers, and a versioned eval set in CI. Do not port the `FULLTEXT + synonym groups` retriever.
14. **AI guardrails as product features**: per-conversation "human takeover", confidence thresholds, opt-out of AI per workspace (the legacy `ai_responder_mode` / `suppressesOurAutoReply()` idea is worth keeping), and a full prompt/response audit trail.

### 13.4 Security

15. **Never ship `.env` or licence/token files.** Secrets from a manager injected at deploy; `.dockerignore`/`.gitignore` audits in CI; secret scanning on every PR.
16. **Reduce the admin blast radius.** Move log viewing, updates and scaling controls out of the tenant-facing admin into an internal ops surface with separate authn (SSO/MFA) and network policy.
17. **Per-record authorization.** Policies for every aggregate (`Conversation`, `Contact`, `Deal`, `Invoice`, `Flow`) with a single `AuthorizesTenantResource` trait; forbid raw `Model::find()` in controllers via static analysis rules.
18. **Session/agent security parity with legacy positives:** keep forced 2FA, session timeout, concurrent-session limits, impersonation audit, and add device binding + step-up auth for billing changes.

### 13.5 Delivery strategy

19. **Modular monolith, enforced by tooling.** Domain modules (`Inbox`, `Crm`, `Campaigns`, `Automation`, `Templates`, `Commerce`, `Billing`, `Channels`, `Ai`) with one-way dependencies and architecture tests (e.g. deptrac) — the legacy shows what happens without this (`331` services, no boundaries).
20. **Strangler-fig migration, not a big-bang port.** Phase 0 (this audit) → Phase 1 schema + tenancy + channel adapter for WhatsApp only → Phase 2 inbox + automation → Phase 3 CRM/commerce/billing → Phase 4 multi-channel + AI. Keep a data bridge (`legacy_source`, `legacy_id`) on every imported row so reconciliation is possible.
21. **Testing gates before feature work:** adapter contract tests (Meta payload fixtures), webhook replay tests, tenant-isolation tests, flow-execution golden tests, and a load test on the send path. The legacy ratio — 19 test files against 285 controllers — must not be inherited.
22. **Observability from day one:** OpenTelemetry traces across webhook → queue → adapter → provider, structured logs with `tenant_id`/`conversation_id`, error budget + SLOs on send latency and webhook processing.
23. **Define an explicit "drop list"** (see §11.2) and publish it, so scope creep does not re-import legacy debt (37 gateways, internal team chat, marketing CMS, ad managers, scrapers, warmers).

---

## Appendix A — Inspected file index (evidence base)

Representative files actually read during this audit (paths relative to `_reference\WaDesk`):

- Manifests: `composer.json`, `package.json`, `node\package.json`, `.env`, `.env.example`, `config\auth.php`, `config\license.php`, `config\license.json`
- Bootstrap/routing: `bootstrap\app.php`, `routes\web.php`, `routes\admin.php`, `routes\api.php`, `routes\api_v1.php`, `routes\app.php`, `routes\bsp.php`, `routes\channels.php`, `routes\console.php`, `routes\telegram.php`
- WhatsApp: `app\Services\Waba\WabaCloudClient.php`, `app\Services\Waba\TemplateClient.php`, `app\Services\Waba\TemplatePayloadBuilder.php`, `app\Http\Controllers\WaWebhookController.php`, `app\Services\InboxDispatcher.php`, `app\Services\UnifiedMessageStream.php`
- Automation: `app\Services\Flow\FlowEnrollmentService.php`, `app\Services\SupportBot\{Retriever,SourceIngestor}.php`, `node\index.js`, `node\services\codeSandbox.js`, `node\services\flowService.js` (listed), `node\classes\BaileysClientManager.js`
- AI: `app\Services\AiAgentService.php`
- Webhooks/events: `app\Services\WebhookService.php`
- Billing: `app\Services\Payment\PaymentGatewayManager.php`
- Other: `extension\manifest.json`, `extension\content.js`
- Schema: all 452 files in `database\migrations\` (parsed for `Schema::create` blocks and column definitions)

## Appendix B — Items requiring Phase 1 verification

1. Whether `ai_provider_keys.api_key` (and `admin_ai_keys`) are encrypted via model casts — column type is plain `text`.
2. Whether Meta inbound messages are deduplicated on `messages.provider_message_id`-equivalent (no unique constraint observed on the webhook path).
3. Whether `BaileysClientManager` performs any validation of the `X-Node-Token` on its own endpoints (Laravel side is documented; Node side not read end-to-end).
4. Which of the 272 tables are actually live (needs a production dump or a code-usage graph).
5. The real functional depth of the 9 social channels (controllers exist; whether each channel's flow execution is complete is not verified).
6. Deep-link/PWA mobile app build (`resources`/`public` assets) — not inspected.
