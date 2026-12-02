/**
 * Orovi — Auth domain types and API.
 *
 * The frontend speaks two distinct auth surfaces:
 *
 *   1. **Supabase Auth (REST)** — the canonical identity provider.
 *      Email/password sign-in and refresh flow through Supabase's
 *      GoTrue endpoints directly from the browser. The returned
 *      ``access_token`` is a Supabase JWT (aud = ``authenticated``)
 *      that the hub has the HMAC secret to verify.
 *
 *   2. **Hub device token exchange** — once the browser holds a
 *      valid Supabase JWT, it calls
 *      ``POST /api/v1/auth/device-register`` ONCE to mint a long-lived
 *      ``hub_token``. The hub_token is what the rest of the app uses
 *      on every subsequent call: stateless, refresh-free, cheap to
 *      verify.
 *
 * The two-step handshake preserves the canonical architecture:
 * Supabase owns identity (email confirmation, password reset, MFA,
 * OAuth). The hub owns device identity (registration, profile
 * provisioning, household anchoring). Neither one is bypassed.
 */

import { z } from "zod";

import { supabaseAnonKey, supabaseUrl, resolveBrowserBaseUrl } from "@/config/env";
import { apiCall } from "@/lib/api/client";
import type { Principal } from "@/lib/auth/principals";

// ---------------------------------------------------------------------------
// Supabase REST — typed wrapper around GoTrue
// ---------------------------------------------------------------------------

const supabaseUserSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().nullable().optional(),
    aud: z.string().optional(),
    role: z.string().optional(),
  })
  .passthrough();

const supabaseTokenResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal("bearer"),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(1),
  user: supabaseUserSchema,
});

export interface SupabaseTokenResponse {
  access_token: string;
  expires_in: number;
  refresh_token: string;
  user: { id: string; email?: string | null };
}

class SupabaseAuthError extends Error {
  readonly status: number;
  readonly code: string;
  constructor(opts: { status: number; code: string; message: string }) {
    super(opts.message);
    this.name = "SupabaseAuthError";
    this.status = opts.status;
    this.code = opts.code;
  }
}

// User-editable acknowledgement metadata is supporting context, never authorization
// or an immutable consent audit. A server audit record is still needed at launch.
export interface LegalAcknowledgement {
  terms_version: string;
  privacy_version: string;
  acknowledged_at: string;
  adult_confirmed: boolean;
}

interface RequestOptions {
  signal?: AbortSignal;
}

async function supabaseGoTrue<T>(
  path: string,
  init: RequestInit,
  options: RequestOptions = {},
): Promise<T> {
  if (!supabaseAnonKey) {
    throw new SupabaseAuthError({
      status: 0,
      code: "supabase_not_configured",
      message:
        "NEXT_PUBLIC_SUPABASE_ANON_KEY is not set. Set it in web/.env.local to a value matching the hub's SUPABASE_ANON_KEY.",
    });
  }
  // Join explicitly rather than `new URL(path, supabaseUrl)`: a
  // leading-slash `path` would resolve against the origin root and
  // drop any base path (e.g. the `/supabase` rewrite prefix used in
  // local development). For a plain-origin URL the result is identical.
  const url = `${resolveBrowserBaseUrl(supabaseUrl).replace(/\/$/, "")}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        apikey: supabaseAnonKey,
        ...(init.headers ?? {}),
      },
      signal: options.signal,
    });
  } catch (err) {
    // ``AbortController.abort()`` rejects fetch with a ``DOMException``
    // (name === "AbortError"). Re-throw unchanged so callers can
    // treat it as a silent cancel — surfacing "This operation was
    // aborted" in the login error slot is misleading user copy.
    if (
      typeof DOMException !== "undefined" &&
      err instanceof DOMException &&
      err.name === "AbortError"
    ) {
      throw err;
    }
    // ``fetch`` rejects with ``TypeError`` for DNS / TLS / connection
    // refused. Re-wrap as ``SupabaseAuthError`` so the login page's
    // ``formatSignInError`` can surface the unreachable-network
    // copy instead of leaking ``"fetch failed"`` to the user.
    if (err instanceof TypeError) {
      throw new SupabaseAuthError({
        status: 0,
        code: "network",
        message: "Cannot reach Supabase Auth. Check your network connection.",
      });
    }
    throw err;
  }
  if (!response.ok) {
    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      // Non-JSON error; fall through with status-only legacy.
    }
    const errorCode =
      parsed !== null && typeof parsed === "object" && parsed !== null && "error_code" in parsed
        ? String((parsed as { error_code?: unknown }).error_code ?? "unknown")
        : response.status === 400
          ? "invalid_grant"
          : "unknown";
    throw new SupabaseAuthError({
      status: response.status,
      code: errorCode,
      message:
        parsed !== null && typeof parsed === "object" && "msg" in parsed
          ? String((parsed as { msg?: unknown }).msg ?? `Supabase Auth ${response.status}`)
          : `Supabase Auth ${response.status}`,
    });
  }
  return (await response.json()) as T;
}

/**
 * Sign in with email + password against Supabase Auth. Returns the
 * freshly-minted Supabase session. On success the caller must
 * immediately follow up with ``exchangeDeviceForHubToken`` so the
 * browser has a hub device token for subsequent API calls.
 */
export async function signInWithPassword(
  email: string,
  password: string,
  options: RequestOptions = {},
): Promise<SupabaseTokenResponse> {
  const raw = await supabaseGoTrue<unknown>(
    "/auth/v1/token?grant_type=password",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    },
    options,
  );
  const parsed = supabaseTokenResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SupabaseAuthError({
      status: 502,
      code: "supabase_envelope_mismatch",
      message: "Supabase returned an unexpected token envelope",
    });
  }
  return parsed.data;
}

// GoTrue REST returns a bare user when confirmation is required, and a
// token response when auto-confirmed. Also accept SDK-style envelopes.
const supabaseSignUpResponseSchema = z.union([
  supabaseTokenResponseSchema.transform((session) => ({ user: session.user, session })),
  z
    .object({ user: supabaseUserSchema, session: supabaseTokenResponseSchema.nullable() })
    .transform((value) => value),
  supabaseUserSchema.transform((user) => ({ user, session: null })),
]);

export interface SupabaseSignUpResponse {
  user: { id: string; email?: string | null };
  session: SupabaseTokenResponse | null;
}

/**
 * Create a new Supabase user via ``POST /auth/v1/signup``. The endpoint
 * returns ``session: null`` when the project requires email
 * confirmation; callers handle that case by surfacing a "check your
 * inbox" message instead of routing straight to the dashboard.
 *
 * When confirmation is disabled (or the project is configured to
 * auto-confirm), the response includes a fully-minted session the
 * caller can immediately trade for a hub device token via
 * ``exchangeDeviceForHubToken`` — same downstream path as
 * ``signInWithPassword``.
 */
export async function signUpWithPassword(
  email: string,
  password: string,
  options: RequestOptions & { legalAcknowledgement?: LegalAcknowledgement } = {},
): Promise<SupabaseSignUpResponse> {
  const raw = await supabaseGoTrue<unknown>(
    typeof window === "undefined"
      ? "/auth/v1/signup"
      : `/auth/v1/signup?redirect_to=${encodeURIComponent(`${window.location.origin}/auth/callback`)}`,
    {
      method: "POST",
      body: JSON.stringify({
        email,
        password,
        ...(options.legalAcknowledgement
          ? { data: { legal_acknowledgement: options.legalAcknowledgement } }
          : {}),
      }),
    },
    options,
  );
  const parsed = supabaseSignUpResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SupabaseAuthError({
      status: 502,
      code: "supabase_envelope_mismatch",
      message: "Supabase returned an unexpected sign-up envelope",
    });
  }
  return parsed.data;
}

/** Validate email-confirmation credentials with Auth before persisting them. */
export async function confirmationSession(fragment: string): Promise<SupabaseTokenResponse> {
  const params = new URLSearchParams(fragment.replace(/^#/, ""));
  if (params.has("error") || params.has("error_code")) {
    throw new Error(
      "This confirmation link has expired or could not be verified. Try signing in, or request a new confirmation email.",
    );
  }
  const access_token = params.get("access_token");
  const refresh_token = params.get("refresh_token");
  const expires_in = Number(params.get("expires_in"));
  if (
    !access_token ||
    !refresh_token ||
    !Number.isInteger(expires_in) ||
    expires_in <= 0 ||
    params.get("type") === "recovery"
  ) {
    throw new Error(
      "This link cannot finish account confirmation. Please sign in with your email and password.",
    );
  }
  const raw = await supabaseGoTrue<unknown>("/auth/v1/user", {
    method: "GET",
    headers: { Authorization: `Bearer ${access_token}` },
  });
  const user = supabaseUserSchema.parse(raw);
  return { access_token, refresh_token, expires_in, user };
}

/**
 * True when the browser has a Supabase anon key wired through
 * Next.js's compile-time ``NEXT_PUBLIC_*`` substitution. Read at
 * module load; safe to read from client components because the
 * value is inlined into the public bundle.
 */
export const isSupabaseConfigured = Boolean(supabaseAnonKey);

/**
 * Refresh an expired access token using the single-use refresh token.
 * Per Supabase Auth's rotation policy, the returned refresh token
 * replaces the stored one; the old one MUST be discarded.
 */
export async function refreshSession(
  refresh_token: string,
  options: RequestOptions = {},
): Promise<SupabaseTokenResponse> {
  const raw = await supabaseGoTrue<unknown>(
    "/auth/v1/token?grant_type=refresh_token",
    {
      method: "POST",
      body: JSON.stringify({ refresh_token }),
    },
    options,
  );
  const parsed = supabaseTokenResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new SupabaseAuthError({
      status: 502,
      code: "supabase_envelope_mismatch",
      message: "Supabase returned an unexpected refresh envelope",
    });
  }
  return parsed.data;
}

/**
 * Revoke the current Supabase access token. Best-effort: a network
 * failure is swallowed by the caller because the browser always wins
 * by clearing localStorage. Per Supabase, the matching refresh token
 * is also invalidated server-side.
 */
export async function signOutSupabase(
  access_token: string,
  options: RequestOptions = {},
): Promise<void> {
  try {
    await supabaseGoTrue<unknown>(
      "/auth/v1/logout",
      {
        method: "POST",
        headers: { Authorization: `Bearer ${access_token}` },
      },
      options,
    );
  } catch {
    // Caller still wipes localStorage regardless.
  }
}

// ---------------------------------------------------------------------------
// Hub exchange — Supabase JWT → hub device token
// ---------------------------------------------------------------------------

const deviceRegisterRequestSchema = z.object({
  name: z.string().min(1).max(200),
  platform: z.string().min(1).max(30),
});
type DeviceRegisterRequest = z.infer<typeof deviceRegisterRequestSchema>;

const deviceRegisterResponseSchema = z.object({
  device_id: z.string(),
  hub_token: z.string(),
});

export interface DeviceRegisterInput {
  name: string;
  platform: string;
}

/**
 * Trade the Supabase access token for a hub device token by hitting
 * the canonical ``POST /api/v1/auth/device-register`` endpoint. The
 * hub verifies the Supabase HMAC, provisions/updates the profile,
 * registers the device, and returns the device_id + hub_token.
 *
 * Throws ``ApiError`` with ``code: "invalid_token"`` (HTTP 401) if
 * the Supabase token is expired, malformed, or was issued by a
 * Supabase project the hub does not trust.
 */
export async function exchangeDeviceForHubToken(
  supabase_access_token: string,
  input: DeviceRegisterInput,
  signal?: AbortSignal,
): Promise<{ device_id: string; hub_token: string }> {
  const body: DeviceRegisterRequest = deviceRegisterRequestSchema.parse(input);
  return apiCall<{ device_id: string; hub_token: string }>({
    path: "/api/v1/auth/device-register",
    method: "POST",
    body,
    schema: deviceRegisterResponseSchema,
    signal,
    // The hub verifies the body via the bearer token, NOT via the
    // standard AuthProvider session — we explicitly send the
    // Supabase JWT here so the device registration is bound to the
    // Supabase identity, not the localStorage hub token.
    authHeaderProvider: () => ({ Authorization: `Bearer ${supabase_access_token}` }),
  });
}

/**
 * Validate the stored hub token by re-fetching the principal from
 * the hub via ``GET /auth/me``. Any 401 is treated as "session
 * expired" so the auth provider can refresh Supabase + re-register
 * the device before clearing local state.
 */
const principalSchema = z
  .object({
    kind: z.union([z.literal("user"), z.literal("device")]),
    profile_id: z.string(),
    household_id: z.string().nullable(),
    user_id: z.string().optional(),
    email: z.string().nullable().optional(),
    role: z.string().nullable().optional(),
    display_name: z.string().nullable().optional(),
    device_id: z.string().optional(),
    device_name: z.string().nullable().optional(),
    device_platform: z.string().nullable().optional(),
  })
  .passthrough() as unknown as z.ZodType<Principal>;

export async function me(signal?: AbortSignal): Promise<Principal> {
  return apiCall<Principal>({
    path: "/api/v1/auth/me",
    method: "GET",
    schema: principalSchema,
    signal,
  });
}

export { SupabaseAuthError };

/** Supabase's published provider settings control which buttons are usable. */
export async function getSocialProviders(
  signal?: AbortSignal,
): Promise<{ google: boolean; apple: boolean }> {
  if (!isSupabaseConfigured) return { google: false, apple: false };
  const raw = await supabaseGoTrue<unknown>("/auth/v1/settings", { method: "GET" }, { signal });
  const settings = z.object({ external: z.record(z.string(), z.boolean()).optional() }).parse(raw);
  return { google: settings.external?.google === true, apple: settings.external?.apple === true };
}

const OAUTH_VERIFIER = "orovi.oauth.pkce.v1";
const base64url = (bytes: Uint8Array) =>
  btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
export async function startSocialSignIn(provider: "google" | "apple"): Promise<string> {
  if (!isSupabaseConfigured) throw new Error("Sign-in is temporarily unavailable.");
  const verifier = base64url(crypto.getRandomValues(new Uint8Array(48)));
  const challenge = base64url(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))),
  );
  sessionStorage.setItem(OAUTH_VERIFIER, JSON.stringify({ verifier, createdAt: Date.now() }));
  const base = resolveBrowserBaseUrl(supabaseUrl).replace(/\/$/, "");
  const url = new URL(`${base}/auth/v1/authorize`, window.location.origin);
  url.search = new URLSearchParams({
    provider,
    redirect_to: `${window.location.origin}/auth/callback`,
    code_challenge: challenge,
    code_challenge_method: "s256",
  }).toString();
  return url.toString();
}

export async function exchangeSocialCode(code: string): Promise<SupabaseTokenResponse> {
  const stored = sessionStorage.getItem(OAUTH_VERIFIER);
  sessionStorage.removeItem(OAUTH_VERIFIER);
  let parsed: unknown = null;
  try {
    parsed = stored ? JSON.parse(stored) : null;
  } catch {
    // Treat damaged browser state as an expired request.
  }
  const value = z.object({ verifier: z.string().min(43), createdAt: z.number() }).safeParse(parsed);
  if (
    !value.success ||
    value.data.createdAt > Date.now() ||
    Date.now() - value.data.createdAt > 10 * 60 * 1000
  )
    throw new Error("This sign-in request expired. Start again from sign in.");
  const raw = await supabaseGoTrue<unknown>("/auth/v1/token?grant_type=pkce", {
    method: "POST",
    body: JSON.stringify({ auth_code: code, code_verifier: value.data.verifier }),
  });
  return supabaseTokenResponseSchema.parse(raw);
}


/** Revoke the captured hub session even after the browser clears local auth. */
export async function signOutHub(hubToken: string): Promise<void> {
  await apiCall({
    path: "/api/v1/auth/logout",
    method: "POST",
    schema: z.object({ signed_out: z.literal(true) }),
    authHeaderProvider: () => ({ Authorization: `Bearer ${hubToken}` }),
  });
}
