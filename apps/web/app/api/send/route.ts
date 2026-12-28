import { NextResponse } from "next/server";
import { sendMessage, sessionToken } from "@/lib/api/server";

/**
 * Send proxy.
 *
 * The composer posts here instead of talking to the API directly, so the
 * bearer token stays in the httpOnly cookie. Policy rejections are passed
 * through with their code intact - the UI shows the reason rather than
 * pretending a blocked message was delivered.
 */

export const runtime = "nodejs";

type Body = {
  conversationId?: unknown;
  body?: unknown;
  category?: unknown;
  templateId?: unknown;
};

const CATEGORIES = new Set(["MARKETING", "UTILITY", "AUTHENTICATION", "SERVICE"]);

export async function POST(request: Request): Promise<NextResponse> {
  const token = await sessionToken();
  if (!token) {
    return NextResponse.json({ error: "unauthenticated" }, { status: 401 });
  }

  let payload: Body;
  try {
    payload = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const conversationId = typeof payload.conversationId === "string" ? payload.conversationId : "";
  const text = typeof payload.body === "string" ? payload.body.trim() : "";
  const category = typeof payload.category === "string" ? payload.category.toUpperCase() : "SERVICE";
  const templateId = typeof payload.templateId === "string" ? payload.templateId : undefined;

  if (!conversationId) {
    return NextResponse.json({ error: "missing_conversation" }, { status: 400 });
  }
  if (!CATEGORIES.has(category)) {
    return NextResponse.json({ error: "invalid_category" }, { status: 400 });
  }
  if (!text && !templateId) {
    return NextResponse.json({ error: "empty_message" }, { status: 400 });
  }

  const result = await sendMessage(token, conversationId, {
    intent: templateId ? "TEMPLATE" : "FREEFORM",
    category,
    ...(text ? { body: text } : {}),
    ...(templateId ? { templateId } : {}),
  });

  if (!result.ok) {
    const status = result.status === 0 ? 503 : result.status;
    return NextResponse.json({ error: "send_failed", code: result.code, reason: result.reason }, { status });
  }

  return NextResponse.json(result.data);
}
