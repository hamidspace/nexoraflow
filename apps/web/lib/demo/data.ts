/**
 * Demo dataset.
 *
 * The UI must be runnable and impressive with zero infrastructure: no Postgres,
 * no Redis, no Meta credentials. This module is the single source for that
 * sandbox data. Anything that would be a real API call is marked demo_* so the
 * interface can label it honestly instead of implying live traffic.
 */

export type DemoContact = {
  id: string;
  name: string;
  phone: string;
  company: string;
  country: string;
  lifecycle: "SUBSCRIBER" | "LEAD" | "MQL" | "SQL" | "OPPORTUNITY" | "CUSTOMER" | "CHURNED";
  consent: "OPTED_IN" | "OPTED_OUT" | "UNKNOWN";
  consentSource: string;
  score: number;
  lastSeen: string;
  tags: string[];
};

export type DemoMessage = {
  id: string;
  direction: "inbound" | "outbound";
  body: string;
  at: string;
  status?: "delivered" | "read" | "sent" | "failed";
  author?: "customer" | "agent" | "ai" | "note";
};

export type DemoConversation = {
  id: string;
  contactId: string;
  contactName: string;
  avatarTone: string;
  status: "OPEN" | "PENDING" | "RESOLVED" | "SNOOZED";
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  channel: "WHATSAPP";
  assignee: string | null;
  aiHandled: boolean;
  unread: number;
  lastAt: string;
  lastSnippet: string;
  serviceWindowMinutes: number | null;
  messages: DemoMessage[];
  aiSuggestion: string;
  aiConfidence: number;
};

export const demoWorkspace = {
  id: "ws_demo_nexora",
  name: "Nexora Demo Workspace",
  slug: "nexora-demo",
  plan: "GROWTH" as const,
  role: "OWNER" as const,
  currency: "USD",
  timezone: "Asia/Karachi",
  whatsappNumber: "+92 300 000 0000",
  qualityRating: "HIGH",
  memberCount: 6,
};

export const demoUser = {
  id: "usr_demo_owner",
  name: "Muhammad Hamid",
  email: "owner@nexoraflow.app",
  role: "Owner",
};

export const demoKpis = [
  {
    label: "Revenue won (MTD)",
    value: 48250,
    delta: 18.4,
    format: "currency" as const,
    hint: "14 deals closed via WhatsApp",
  },
  {
    label: "Pipeline value",
    value: 312400,
    delta: 9.2,
    format: "currency" as const,
    hint: "72 open deals",
  },
  {
    label: "First response",
    value: 74,
    delta: -31.5,
    format: "seconds" as const,
    hint: "AI handled 68% of first replies",
  },
  {
    label: "AI resolution rate",
    value: 68.3,
    delta: 5.7,
    format: "percent" as const,
    hint: "Escalations down 12% week over week",
  },
];

export const revenueTrend = [
  { day: "Nov 18", revenue: 2400, conversations: 128 },
  { day: "Nov 19", revenue: 3100, conversations: 142 },
  { day: "Nov 20", revenue: 2850, conversations: 136 },
  { day: "Nov 21", revenue: 3900, conversations: 171 },
  { day: "Nov 22", revenue: 3600, conversations: 158 },
  { day: "Nov 23", revenue: 4150, conversations: 189 },
  { day: "Nov 24", revenue: 3800, conversations: 165 },
  { day: "Nov 25", revenue: 4900, conversations: 203 },
  { day: "Nov 26", revenue: 5200, conversations: 214 },
  { day: "Nov 27", revenue: 4750, conversations: 198 },
  { day: "Nov 28", revenue: 6100, conversations: 236 },
  { day: "Nov 29", revenue: 5400, conversations: 221 },
  { day: "Nov 30", revenue: 6800, conversations: 258 },
  { day: "Dec 01", revenue: 3250, conversations: 112 },
];

export const channelMix = [
  { name: "WhatsApp inbound", value: 62 },
  { name: "AI outbound", value: 23 },
  { name: "Campaign replies", value: 15 },
];

export const demoContacts: DemoContact[] = [
  { id: "c1", name: "Ayesha Khan", phone: "+92 321 555 0117", company: "Northline Retail", country: "PK", lifecycle: "OPPORTUNITY", consent: "OPTED_IN", consentSource: "website_form", score: 87, lastSeen: "2026-12-01T08:41:00Z", tags: ["enterprise", "pricing"] },
  { id: "c2", name: "Omar Farooq", phone: "+92 300 555 0142", company: "Farooq Logistics", country: "PK", lifecycle: "SQL", consent: "OPTED_IN", consentSource: "webchat_optin", score: 74, lastSeen: "2026-12-01T07:55:00Z", tags: ["demo-booked"] },
  { id: "c3", name: "Sara Malik", phone: "+971 50 555 0198", company: "Malik Interiors", country: "AE", lifecycle: "LEAD", consent: "UNKNOWN", consentSource: "inbound_message", score: 52, lastSeen: "2026-11-30T18:20:00Z", tags: ["catalog"] },
  { id: "c4", name: "Bilal Ahmed", phone: "+92 333 555 0164", company: "Ahmed Traders", country: "PK", lifecycle: "CUSTOMER", consent: "OPTED_IN", consentSource: "checkout", score: 91, lastSeen: "2026-11-30T15:02:00Z", tags: ["renewal", "vip"] },
  { id: "c5", name: "Nida Hassan", phone: "+92 345 555 0120", company: "Hassan Clinics", country: "PK", lifecycle: "MQL", consent: "OPTED_OUT", consentSource: "stop_keyword", score: 61, lastSeen: "2026-11-29T11:30:00Z", tags: ["healthcare"] },
  { id: "c6", name: "Imran Sheikh", phone: "+966 55 555 0177", company: "Sheikh Foods", country: "SA", lifecycle: "OPPORTUNITY", consent: "OPTED_IN", consentSource: "whatsapp_cta", score: 79, lastSeen: "2026-11-29T09:12:00Z", tags: ["franchise"] },
  { id: "c7", name: "Hina Rauf", phone: "+92 311 555 0133", company: "Rauf Studio", country: "PK", lifecycle: "SUBSCRIBER", consent: "OPTED_IN", consentSource: "campaign_form", score: 44, lastSeen: "2026-11-28T20:04:00Z", tags: ["newsletter"] },
  { id: "c8", name: "Zain Ali", phone: "+92 302 555 0189", company: "Ali Motors", country: "PK", lifecycle: "CHURNED", consent: "OPTED_OUT", consentSource: "agent_request", score: 23, lastSeen: "2026-11-20T13:47:00Z", tags: ["winback"] },
];

export const demoConversations: DemoConversation[] = [
  {
    id: "conv1",
    contactId: "c1",
    contactName: "Ayesha Khan",
    avatarTone: "indigo",
    status: "OPEN",
    priority: "HIGH",
    channel: "WHATSAPP",
    assignee: "Muhammad Hamid",
    aiHandled: true,
    unread: 2,
    lastAt: "2026-12-01T08:41:00Z",
    lastSnippet: "Can you send the enterprise tier breakdown?",
    serviceWindowMinutes: 372,
    aiSuggestion:
      "Share the Business tier limits (20 seats, 5 numbers, 150k messages) and offer a 20-minute walkthrough. Do not quote discount - no approval on record.",
    aiConfidence: 0.86,
    messages: [
      { id: "m1", direction: "inbound", body: "Hi, we are evaluating your platform for our retail chain.", at: "2026-12-01T08:22:00Z", author: "customer" },
      { id: "m2", direction: "outbound", body: "Happy to help, Ayesha. How many WhatsApp numbers and agents would you need on day one?", at: "2026-12-01T08:24:00Z", status: "read", author: "ai" },
      { id: "m3", direction: "inbound", body: "Around 3 numbers and 12 agents across two cities.", at: "2026-12-01T08:31:00Z", author: "customer" },
      { id: "m4", direction: "outbound", body: "That fits the Business tier. Sending the full breakdown now - includes multi-number routing and AI agent limits.", at: "2026-12-01T08:33:00Z", status: "read", author: "ai" },
      { id: "m5", direction: "inbound", body: "Can you send the enterprise tier breakdown?", at: "2026-12-01T08:41:00Z", author: "customer" },
      { id: "m6", direction: "outbound", body: "Internal: enterprise pricing needs approval from finance before quoting.", at: "2026-12-01T08:42:00Z", author: "note" },
    ],
  },
  {
    id: "conv2",
    contactId: "c4",
    contactName: "Bilal Ahmed",
    avatarTone: "teal",
    status: "OPEN",
    priority: "URGENT",
    channel: "WHATSAPP",
    assignee: null,
    aiHandled: false,
    unread: 4,
    lastAt: "2026-12-01T08:12:00Z",
    lastSnippet: "The order says delivered but nothing arrived.",
    serviceWindowMinutes: 1140,
    aiSuggestion:
      "Escalate: delivery dispute requires order lookup plus carrier contact. Do not promise a refund.",
    aiConfidence: 0.42,
    messages: [
      { id: "m1", direction: "inbound", body: "The order says delivered but nothing arrived.", at: "2026-12-01T08:05:00Z", author: "customer" },
      { id: "m2", direction: "outbound", body: "I am sorry about that. Let me check the tracking with the carrier now.", at: "2026-12-01T08:07:00Z", status: "delivered", author: "ai" },
      { id: "m3", direction: "inbound", body: "This is the second time. I want to speak to a human.", at: "2026-12-01T08:12:00Z", author: "customer" },
    ],
  },
  {
    id: "conv3",
    contactId: "c3",
    contactName: "Sara Malik",
    avatarTone: "amber",
    status: "PENDING",
    priority: "NORMAL",
    channel: "WHATSAPP",
    assignee: "Support desk",
    aiHandled: true,
    unread: 0,
    lastAt: "2026-11-30T18:20:00Z",
    lastSnippet: "Sharing the catalogue again, thanks.",
    serviceWindowMinutes: null,
    aiSuggestion:
      "Window closed. Use the approved 'catalog_followup' utility template (en) to re-open the conversation.",
    aiConfidence: 0.71,
    messages: [
      { id: "m1", direction: "inbound", body: "Do you ship to Dubai?", at: "2026-11-29T16:40:00Z", author: "customer" },
      { id: "m2", direction: "outbound", body: "Yes - 3 to 5 working days with DDP pricing.", at: "2026-11-29T16:44:00Z", status: "read", author: "ai" },
      { id: "m3", direction: "outbound", body: "Sharing the catalogue again, thanks.", at: "2026-11-30T18:20:00Z", status: "delivered", author: "agent" },
    ],
  },
  {
    id: "conv4",
    contactId: "c2",
    contactName: "Omar Farooq",
    avatarTone: "violet",
    status: "OPEN",
    priority: "NORMAL",
    channel: "WHATSAPP",
    assignee: "Muhammad Hamid",
    aiHandled: true,
    unread: 1,
    lastAt: "2026-11-30T15:44:00Z",
    lastSnippet: "Thursday 3pm works for the demo.",
    serviceWindowMinutes: 980,
    aiSuggestion:
      "Confirm Thursday 15:00 PKT, create the appointment and send a calendar confirmation template.",
    aiConfidence: 0.93,
    messages: [
      { id: "m1", direction: "inbound", body: "Thursday 3pm works for the demo.", at: "2026-11-30T15:44:00Z", author: "customer" },
      { id: "m2", direction: "outbound", body: "Booked for Thursday 15:00 PKT. You will get a reminder 24h before.", at: "2026-11-30T15:46:00Z", status: "delivered", author: "ai" },
    ],
  },
  {
    id: "conv5",
    contactId: "c6",
    contactName: "Imran Sheikh",
    avatarTone: "rose",
    status: "SNOOZED",
    priority: "LOW",
    channel: "WHATSAPP",
    assignee: "Sales",
    aiHandled: false,
    unread: 0,
    lastAt: "2026-11-29T09:12:00Z",
    lastSnippet: "Will review the franchise deck this week.",
    serviceWindowMinutes: 260,
    aiSuggestion: "Follow up in 3 days with the franchise calculator when the window reopens.",
    aiConfidence: 0.64,
    messages: [
      { id: "m1", direction: "outbound", body: "Here is the franchise deck with unit economics.", at: "2026-11-29T08:50:00Z", status: "read", author: "agent" },
      { id: "m2", direction: "inbound", body: "Will review the franchise deck this week.", at: "2026-11-29T09:12:00Z", author: "customer" },
    ],
  },
];

export const demoStages = [
  { id: "s1", name: "New lead", probability: 10, color: "indigo" },
  { id: "s2", name: "Qualified", probability: 30, color: "sky" },
  { id: "s3", name: "Proposal", probability: 55, color: "violet" },
  { id: "s4", name: "Negotiation", probability: 75, color: "amber" },
  { id: "s5", name: "Won", probability: 100, color: "emerald" },
];

export const demoDeals = [
  { id: "d1", title: "Northline Retail - 3 numbers", contact: "Ayesha Khan", stageId: "s3", value: 24000, owner: "Muhammad Hamid", aiScore: 87, nextAction: "Send enterprise breakdown", source: "WhatsApp inbound" },
  { id: "d2", title: "Farooq Logistics - annual plan", contact: "Omar Farooq", stageId: "s2", value: 14400, owner: "Sales", aiScore: 74, nextAction: "Demo Thursday 15:00", source: "Web chat" },
  { id: "d3", title: "Sheikh Foods - franchise rollout", contact: "Imran Sheikh", stageId: "s4", value: 68000, owner: "Muhammad Hamid", aiScore: 79, nextAction: "Franchise calculator follow-up", source: "Campaign reply" },
  { id: "d4", title: "Ahmed Traders - renewal", contact: "Bilal Ahmed", stageId: "s5", value: 9600, owner: "Sales", aiScore: 91, nextAction: "Renewal invoice sent", source: "Existing customer" },
  { id: "d5", title: "Hassan Clinics - starter", contact: "Nida Hassan", stageId: "s1", value: 3600, owner: "Unassigned", aiScore: 61, nextAction: "Qualify budget", source: "Instagram" },
  { id: "d6", title: "Malik Interiors - catalog pilot", contact: "Sara Malik", stageId: "s2", value: 5400, owner: "Sales", aiScore: 52, nextAction: "Re-open window with template", source: "WhatsApp inbound" },
  { id: "d7", title: "Rauf Studio - growth plan", contact: "Hina Rauf", stageId: "s1", value: 2880, owner: "Unassigned", aiScore: 44, nextAction: "Send pricing page", source: "Newsletter" },
];

export const demoAgents = [
  {
    id: "a1",
    name: "Sales Copilot",
    type: "SALES",
    status: "Active",
    model: "gpt-4o-mini",
    provider: "openai",
    confidence: 0.82,
    conversations: 412,
    resolution: 71,
    tools: ["get_available_slots", "update_deal_stage", "send_template"],
    knowledge: ["Product catalogue", "Pricing FAQ"],
  },
  {
    id: "a2",
    name: "Support Resolver",
    type: "SUPPORT",
    status: "Active",
    model: "gpt-4o-mini",
    provider: "openai",
    confidence: 0.68,
    conversations: 968,
    resolution: 64,
    tools: ["get_order_status", "escalate_to_human"],
    knowledge: ["Shipping policy", "Returns policy", "Troubleshooting"],
  },
  {
    id: "a3",
    name: "Lead Qualifier",
    type: "LEAD_QUALIFICATION",
    status: "Active",
    model: "gpt-4o-mini",
    provider: "openai",
    confidence: 0.77,
    conversations: 305,
    resolution: 88,
    tools: ["update_deal_stage", "book_appointment"],
    knowledge: ["Qualification checklist"],
  },
  {
    id: "a4",
    name: "Booking Assistant",
    type: "APPOINTMENT_BOOKING",
    status: "Paused",
    model: "gpt-4o-mini",
    provider: "openai",
    confidence: 0.74,
    conversations: 141,
    resolution: 79,
    tools: ["get_available_slots", "book_appointment"],
    knowledge: ["Service menu"],
  },
];

export const demoTemplates = [
  { id: "t1", name: "order_update", category: "UTILITY", language: "en", status: "APPROVED", lastUsed: "2026-12-01T07:20:00Z" },
  { id: "t2", name: "catalog_followup", category: "UTILITY", language: "en", status: "APPROVED", lastUsed: "2026-11-30T18:20:00Z" },
  { id: "t3", name: "black_friday_offer", category: "MARKETING", language: "en", status: "APPROVED", lastUsed: "2026-11-28T09:00:00Z" },
  { id: "t4", name: "renewal_reminder", category: "MARKETING", language: "en", status: "PENDING", lastUsed: null },
  { id: "t5", name: "appointment_confirm", category: "UTILITY", language: "en", status: "APPROVED", lastUsed: "2026-11-30T15:46:00Z" },
];

export const demoCampaigns = [
  { id: "cmp1", name: "December restock alert", status: "SCHEDULED", audience: 4820, sent: 0, replies: 0, cost: 142.6, template: "black_friday_offer", consentCoverage: 96 },
  { id: "cmp2", name: "Renewal reminders - Q4", status: "RUNNING", audience: 1240, sent: 864, replies: 71, cost: 38.4, template: "renewal_reminder", consentCoverage: 100 },
  { id: "cmp3", name: "Win-back dormant customers", status: "DRAFT", audience: 2310, sent: 0, replies: 0, cost: 68.2, template: "black_friday_offer", consentCoverage: 61 },
  { id: "cmp4", name: "Onboarding tips series", status: "COMPLETED", audience: 940, sent: 940, replies: 128, cost: 27.9, template: "catalog_followup", consentCoverage: 99 },
];

export const demoRateCard = [
  { country: "PK", category: "MARKETING", rate: 0.0296 },
  { country: "PK", category: "UTILITY", rate: 0.0108 },
  { country: "PK", category: "AUTHENTICATION", rate: 0.0108 },
  { country: "AE", category: "MARKETING", rate: 0.0412 },
  { country: "AE", category: "UTILITY", rate: 0.0186 },
  { country: "SA", category: "MARKETING", rate: 0.0384 },
  { country: "SA", category: "UTILITY", rate: 0.0168 },
];

export const demoActivities = [
  { id: "e1", at: "2026-12-01T08:42:00Z", actor: "Muhammad Hamid", action: "added internal note", target: "Ayesha Khan" },
  { id: "e2", at: "2026-12-01T08:33:00Z", actor: "Sales Copilot", action: "sent AI reply", target: "Ayesha Khan" },
  { id: "e3", at: "2026-12-01T08:12:00Z", actor: "Policy engine", action: "escalated to human", target: "Bilal Ahmed" },
  { id: "e4", at: "2026-12-01T07:55:00Z", actor: "Lead Qualifier", action: "booked appointment", target: "Omar Farooq" },
  { id: "e5", at: "2026-11-30T18:20:00Z", actor: "Campaign builder", action: "sent template", target: "Sara Malik" },
];

export const demoSamplePolicy = {
  contactName: "Sara Malik",
  category: "MARKETING" as const,
  consent: "UNKNOWN" as const,
  serviceWindowMinutes: null,
  template: "renewal_reminder",
  verdict: "Blocked - marketing requires explicit opt-in",
};

export function findConversation(id: string): DemoConversation | undefined {
  return demoConversations.find((c) => c.id === id);
}
