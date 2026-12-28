import { NextResponse } from "next/server";
import { login } from "@/lib/api/server";
import { COOKIE_SECURE, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "@/lib/session";

/**
 * Session boundary.
 *
 * The browser never sees the API token: this handler exchanges credentials for
 * a token, stores it in an httpOnly cookie and returns only the display fields.
 */

export const runtime = "nodejs";

type Body = { email?: unknown; password?: unknown };

export async function POST(request: Request): Promise<NextResponse> {
  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const email = typeof body.email === "string" ? body.email.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!email || !password) {
    return NextResponse.json({ error: "missing_credentials" }, { status: 400 });
  }

  const result = await login(email, password);
  if (!result.ok) {
    // 401 for bad credentials, 503 when the API service is not reachable. The
    // distinction matters: one is a user error, the other is an outage.
    const status = result.status === 401 ? 401 : 503;
    return NextResponse.json(
      { error: status === 401 ? "invalid_credentials" : "api_unavailable", code: result.code },
      { status },
    );
  }

  const response = NextResponse.json({
    ok: true,
    user: { name: result.data.user.name, email: result.data.user.email, role: result.data.user.role },
  });

  response.cookies.set({
    name: SESSION_COOKIE,
    value: result.data.token,
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });

  return response;
}

export async function DELETE(): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ name: SESSION_COOKIE, value: "", path: "/", maxAge: 0 });
  return response;
}
