import { z } from "zod";

import type { Principal } from "./principals";

/**
 * Orovi — session storage.
 *
 * Three keys live in `localStorage` for an authenticated user:
 *
 *  - ``orovi.session.token.v1``     : hub device JWT (preferred
 *    for hub calls; survives across tab reloads).
 *  - ``orovi.session.principal.v1`` : cached ``Principal`` as
 *    returned by ``/auth/me`` (validates against the hub on mount).
 *  - ``orovi.session.supabase.v1``  : Supabase Auth session
 *    (``{access_token, refresh_token, expires_at, user}``) used to
 *    refresh the access token and to mint fresh hub tokens.
 *
 * The browser holds whatever token was used to sign in: Supabase
 * issues an ``access_token`` that ``/auth/device-register`` exchanges
 * for a long-lived ``hub_token``. Subsequent calls use the hub
 * token; when the Supabase access token approaches expiry we
 * refresh and re-register so the hub token is also freshly bound.
 *
 * Tokens never leave the browser scope (memory + localStorage).
 * Server-side rendering sees only a server-issued HttpOnly cookie
 * (Phase X, when auth lands server-side).
 */

const TOKEN_STORAGE_KEY = "orovi.session.token.v1";
const PRINCIPAL_STORAGE_KEY = "orovi.session.principal.v1";
const SUPABASE_STORAGE_KEY = "orovi.session.supabase.v1";

const principalSchema = z.object({
  kind: z.union([z.literal("user"), z.literal("device")]),
  profile_id: z.string(),
  household_id: z.string().nullable(),
}).passthrough();

const supabaseUserSchema = z.object({
  id: z.string(),
  email: z.string().nullable().optional(),
}).passthrough();

const supabaseSessionSchema = z.object({
  version: z.literal(1),
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  /** Unix seconds (Supabase `/auth/v1/token` returns seconds, not ms). */
  expires_at: z.number().int().positive(),
  user: supabaseUserSchema,
});

export interface SupabaseSession {
  version: 1;
  access_token: string;
  refresh_token: string;
  /** Unix seconds at which the access token expires. */
  expires_at: number;
  user: { id: string; email?: string | null };
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readToken(): string | null {
  const storage = getStorage();
  if (!storage) return null;
  return storage.getItem(TOKEN_STORAGE_KEY);
}

export function writeToken(token: string): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken(): void {
  const storage = getStorage();
  if (!storage) return;
  storage.removeItem(TOKEN_STORAGE_KEY);
  storage.removeItem(PRINCIPAL_STORAGE_KEY);
  storage.removeItem(SUPABASE_STORAGE_KEY);
}

/**
 * Read the cached principal from localStorage. Returns ``null`` if
 * the cached value is missing or fails schema verification (corrupted
 * by a third-party extension, manually edited by the user, left over
 * from a previous schema version, etc.).
 */
export function readPrincipal(): Principal | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(PRINCIPAL_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = principalSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    return parsed.data as unknown as Principal;
  } catch {
    // Corrupted or unparseable JSON in localStorage.
    return null;
  }
}

export function writePrincipal(principal: Principal): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(PRINCIPAL_STORAGE_KEY, JSON.stringify(principal));
}

/**
 * Read the cached Supabase Auth session. Returns ``null`` if the
 * value is missing, fails schema verification, or any field has
 * been cleared by ``clearToken()``.
 */
export function readSupabaseSession(): SupabaseSession | null {
  const storage = getStorage();
  if (!storage) return null;
  const raw = storage.getItem(SUPABASE_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = supabaseSessionSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    return parsed.data as SupabaseSession;
  } catch {
    return null;
  }
}

export function writeSupabaseSession(session: SupabaseSession): void {
  const storage = getStorage();
  if (!storage) return;
  storage.setItem(SUPABASE_STORAGE_KEY, JSON.stringify(session));
}

/**
 * Build the Authorization header for outbound calls to the hub.
 *
 * Returns an empty object when the browser has no token so callers
 * can decide:
 *   - Some routes need to short-circuit and redirect to /login.
 *   - Most routes carry on; a 401 envelope follows and the AuthProvider
 *     surfaces the result.
 */
export function authHeader(): Record<string, string> {
  const token = readToken();
  if (!token) return {};
  return { Authorization: `Bearer ${token}` };
}

/** Stable per-browser identity keeps logout from revoking another browser's device. */
export function browserDeviceName(): string {
  const storage = getStorage();
  const key = "orovi.device.browser.v1";
  try {
    const stored = storage?.getItem(key);
    if (stored && /^[0-9a-f-]{36}$/i.test(stored)) return `Web Dashboard ${stored}`;
  } catch { /* unavailable storage gets an independent registration */ }
  const id = crypto.randomUUID();
  try { storage?.setItem(key, id); } catch { /* memory-only browser session */ }
  return `Web Dashboard ${id}`;
}
