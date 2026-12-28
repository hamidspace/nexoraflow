import { cookies } from "next/headers";
import { API_BASE_URL, SESSION_COOKIE } from "@/lib/session";
import type {
  ApiFailure,
  ContactDTO,
  ConversationDTO,
  LoginResponse,
  MessageDTO,
  SessionUserDTO,
  WorkspaceDTO,
} from "@/lib/api/types";

/**
 * Server-side API access.
 *
 * Every loader is failure-tolerant on purpose: if the API service is not
 * running, the workspace falls back to the seeded dataset instead of throwing
 * a 500. The returned `live` flag is what the UI uses to label the data
 * honestly, so nothing pretends to be production traffic.
 */

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; code: string; reason?: string };

const REQUEST_TIMEOUT_MS = 2500;

async function request<T>(
  path: string,
  init: { method?: "GET" | "POST" | "DELETE"; token?: string; body?: unknown } = {},
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: init.method ?? "GET",
      headers: {
        accept: "application/json",
        ...(init.body ? { "content-type": "application/json" } : {}),
        ...(init.token ? { authorization: `Bearer ${init.token}` } : {}),
      },
      body: init.body ? JSON.stringify(init.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      let failure: ApiFailure = { error: "request_failed" };
      try {
        failure = (await response.json()) as ApiFailure;
      } catch {
        // Non-JSON error body: keep the generic code.
      }
      return {
        ok: false,
        status: response.status,
        code: failure.code ?? failure.error ?? `http_${response.status}`,
        reason: failure.reason,
      };
    }

    if (response.status === 204) return { ok: true, data: undefined as T };
    return { ok: true, data: (await response.json()) as T };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      code: "api_unreachable",
      reason: error instanceof Error ? error.message : undefined,
    };
  }
}

export async function sessionToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export type WorkspaceSession = {
  token: string;
  user: SessionUserDTO;
  workspace: WorkspaceDTO | null;
};

/** Resolves the signed-in session, or null when the visitor is anonymous. */
export async function loadSession(): Promise<WorkspaceSession | null> {
  const token = await sessionToken();
  if (!token) return null;

  const me = await request<{ user: SessionUserDTO }>("/v1/auth/me", { token });
  if (!me.ok) return null;

  const workspace = await request<{ workspace: WorkspaceDTO }>("/v1/workspace", { token });
  return {
    token,
    user: me.data.user,
    workspace: workspace.ok ? workspace.data.workspace : null,
  };
}

export type InboxResult = {
  live: boolean;
  conversations: ConversationDTO[];
  messagesByConversation: Record<string, MessageDTO[]>;
  failure?: string;
};

export async function loadConversations(limit = 25): Promise<InboxResult> {
  const token = await sessionToken();
  if (!token) return { live: false, conversations: [], messagesByConversation: {}, failure: "no_session" };

  const list = await request<{ conversations: ConversationDTO[] }>(`/v1/conversations?limit=${limit}`, { token });
  if (!list.ok) {
    return { live: false, conversations: [], messagesByConversation: {}, failure: list.code };
  }

  // Thread histories are fetched in parallel, capped so a wide inbox cannot
  // turn one page render into dozens of round trips.
  const conversations = list.data.conversations;
  const head = conversations.slice(0, 6);
  const histories = await Promise.all(
    head.map(async (conversation) => {
      const messages = await request<{ messages: MessageDTO[] }>(
        `/v1/conversations/${encodeURIComponent(conversation.id)}/messages?limit=50`,
        { token },
      );
      return [conversation.id, messages.ok ? messages.data.messages : []] as const;
    }),
  );

  return {
    live: true,
    conversations,
    messagesByConversation: Object.fromEntries(histories),
  };
}

export type ContactsResult = {
  live: boolean;
  contacts: ContactDTO[];
  failure?: string;
};

export async function loadContacts(limit = 50): Promise<ContactsResult> {
  const token = await sessionToken();
  if (!token) return { live: false, contacts: [], failure: "no_session" };

  const list = await request<{ contacts: ContactDTO[] }>(`/v1/contacts?limit=${limit}`, { token });
  if (!list.ok) return { live: false, contacts: [], failure: list.code };
  return { live: true, contacts: list.data.contacts };
}

export type WorkspaceResult = {
  live: boolean;
  workspace: WorkspaceDTO | null;
  user: SessionUserDTO | null;
  failure?: string;
};

export async function loadWorkspace(): Promise<WorkspaceResult> {
  const session = await loadSession();
  if (!session) return { live: false, workspace: null, user: null, failure: "no_session" };
  return { live: true, workspace: session.workspace, user: session.user };
}

/** Used by the login route handler; returns the raw result so failures keep their status. */
export async function login(email: string, password: string): Promise<ApiResult<LoginResponse>> {
  return request<LoginResponse>("/v1/auth/login", { method: "POST", body: { email, password } });
}

/** Used by the send route handler. */
export async function sendMessage(
  token: string,
  conversationId: string,
  payload: { intent: "FREEFORM" | "TEMPLATE"; category: string; body?: string; templateId?: string },
): Promise<ApiResult<{ messageId: string; providerMessageId: string | null; demo: boolean }>> {
  return request<{ messageId: string; providerMessageId: string | null; demo: boolean }>(
    `/v1/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      token,
      body: payload,
    },
  );
}
