/**
 * Session cookie shared by the Next route handlers and the server components.
 * The token itself never reaches the browser as readable JS: the cookie is
 * httpOnly and the browser only ever talks to /api/session and /api/send.
 */

export const SESSION_COOKIE =
  process.env.SESSION_COOKIE_NAME && process.env.SESSION_COOKIE_NAME.length > 0
    ? process.env.SESSION_COOKIE_NAME
    : "konnektly_session";

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export const API_BASE_URL = (
  process.env.API_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:4000"
).replace(/\/$/, "");

/**
 * `Secure` is required in production but breaks `next start` over plain http,
 * so the flag can be overridden explicitly for local production builds.
 */
export const COOKIE_SECURE =
  process.env.COOKIE_SECURE !== undefined
    ? process.env.COOKIE_SECURE === "true"
    : process.env.NODE_ENV === "production";
