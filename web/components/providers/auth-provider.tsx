"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  confirmationSession,
  exchangeSocialCode,
  exchangeDeviceForHubToken,
  me,
  refreshSession,
  signInWithPassword,
  signOutSupabase,
  signOutHub,
  signUpWithPassword,
  SupabaseAuthError,
} from "@/lib/api/auth";
import type { LegalAcknowledgement } from "@/lib/api/auth";
import {
  clearToken,
  browserDeviceName,
  readPrincipal,
  readSupabaseSession,
  readToken,
  writePrincipal,
  writeSupabaseSession,
  writeToken,
  type SupabaseSession,
} from "@/lib/auth/session";
import type { Principal } from "@/lib/auth/principals";
import { ApiError } from "@/lib/api/errors";
import { registerAuthErrorHandler, clearAuthErrorHandler } from "@/lib/api/client";

/**
 * Auth provider — Orovi's two-step handshake in motion.
 *
 * Step 1 — Supabase Auth (email + password). The browser hits
 * Supabase's GoTrue endpoint directly (no hub indirection); Supabase
 * returns an ``access_token`` with ``aud: authenticated``.
 *
 * Step 2 — Hub device exchange. The browser POSTs the Supabase
 * ``access_token`` to ``/api/v1/auth/device-register`` which calls
 * ``get_or_create_profile`` on the hub and issues a long-lived
 * ``hub_token`` for the rest of the app.
 *
 * Persistence: all three keys (``token``, ``principal``, and a new
 * ``supabase`` session) land in localStorage so a refresh drops the
 * user back into the same principal without re-prompting.
 *
 * Recovery: if the Supabase access token expires between visits, we
 * refresh it transparently on mount BEFORE calling /auth/me, so a
 * correctly configured user with a stored refresh token never sees a
 * login prompt on tab restore. If refresh or device exchange fails
 * we clear local state and let ``RequireAuth`` redirect to /login.
 */

export interface AuthContextValue {
  principal: Principal | null;
  ready: boolean;
  /** True while the async /auth/me validation is in flight. */
  validating: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  /**
   * Create a brand-new Orovi account. Returns when Supabase has
   * either minted a session (and the hub device exchange has
   * succeeded — the cached principal reflects the new user) or
   * confirmed the user object without a session (email
   * confirmation required). The latter resolves with
   * ``awaitingEmailConfirmation: true`` so the caller can route
   * the user to a "check your inbox" affordance instead of the
   * dashboard.
   */
  signUp: (
    email: string,
    password: string,
    legalAcknowledgement?: LegalAcknowledgement,
  ) => Promise<{ awaitingEmailConfirmation: boolean }>;
  confirmEmail: (fragment: string) => Promise<void>;
  finishSocialSignIn: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Trigger a token refresh and re-validation. Called by API client on 401. */
  triggerRevalidate: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Refresh 60 seconds before expiry so a slow network round-trip doesn't 401. */
const REFRESH_LEEWAY_SECONDS = 60;

function toStoredSession(raw: {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; email?: string | null };
}): SupabaseSession {
  const nowSeconds = Math.floor(Date.now() / 1000);
  return {
    version: 1,
    access_token: raw.access_token,
    refresh_token: raw.refresh_token,
    expires_at: nowSeconds + raw.expires_in,
    user: { id: raw.user.id, email: raw.user.email ?? null },
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [principal, setPrincipal] = useState<Principal | null>(null);
  const [ready, setReady] = useState(false);
  const [validating, setValidating] = useState(true);

  // Single-flight lock so a single /auth/me 401 doesn't trigger two
  // concurrent refresh+device-register chains. The lock clears once
  // one chain resolves either way.
  const refreshLockRef = useRef<Promise<boolean> | null>(null);
  const validationControllerRef = useRef<AbortController | null>(null);
  const authGenerationRef = useRef(0);

  // `clearAuthState` is the canonical way to log the user out. It
  // wipes localStorage AND the in-memory principal so RequireAuth's
  // `ready && !principal` redirect logic kicks in immediately.
  // Re-routing this through a single helper avoids the trap of
  // clearing one side (storage) and forgetting the other (state).
  const clearAuthState = useCallback(() => {
    authGenerationRef.current += 1;
    validationControllerRef.current?.abort();
    // Query keys are shared between accounts. Cancel old reads and remove
    // their results before another account can mount protected screens.
    void queryClient.cancelQueries();
    queryClient.clear();
    clearToken();
    setPrincipal(null);
  }, [queryClient]);

  const triggerRevalidate = useCallback(async () => {
    const controller = new AbortController();
    validationControllerRef.current = controller;
    setValidating(true);
    try {
      await revalidate(controller.signal, refreshLockRef, {
        clearAuthState,
        setPrincipal,
      });
    } catch (err) {
      console.error("[orovi-auth] triggerRevalidate failed:", err);
    } finally {
      if (!controller.signal.aborted) setValidating(false);
    }
  }, [clearAuthState, setPrincipal]);

  useEffect(() => {
    const controller = new AbortController();
    validationControllerRef.current = controller;

    void (async () => {
      // 1. Synchronous hydration so RequireAuth can render
      //    immediately off the cached principal without a flash.
      //    The cache is the source of truth for "who is signed in";
      //    revalidate() below either confirms it (and writes the
      //    refreshed principal back) or clears BOTH the cache and
      //    the in-memory principal on auth failure.
      const cachedPrincipal = readPrincipal();
      if (cachedPrincipal) {
        setPrincipal(cachedPrincipal);
      }
      setReady(true);

      // 2. Background re-validation. Successful runs write the live
      //    principal back to BOTH localStorage AND React state so the
      //    UI reflects server-side updates (display name, role, etc.)
      //    on the next paint. Confirmed-auth failures route through
      //    `clearAuthState` so RequireAuth re-checks and the user
      //    lands on /login. Transport-only failures are swallowed
      //    (see comment below) — RequireAuth re-evaluates on the
      //    next interaction.
      try {
        await revalidate(controller.signal, refreshLockRef, {
          clearAuthState,
          setPrincipal,
        });
      } catch (err) {
        // Non-401 / non-auth failure (network blip, env outage,
        // server restart). Log the error for observability but don't
        // clear auth state — the cached principal remains so the user
        // can still navigate. RequireAuth will re-check on the next
        // interaction. We avoid React 18 unhandled rejection warnings.
        console.error("[orovi-auth] revalidate failed:", err);
      } finally {
        if (!controller.signal.aborted) setValidating(false);
      }
    })();

    return () => controller.abort();
    // refreshLockRef is a stable ref; intentionally empty deps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearAuthState]);

  // Register the auth error handler so API client can trigger revalidation on 401
  useEffect(() => {
    registerAuthErrorHandler(triggerRevalidate);
    return () => clearAuthErrorHandler();
  }, [triggerRevalidate]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && !event.key.startsWith("orovi.session.")) return;
      // A different tab changed identity. Reload the provider tree so no
      // old account state or in-flight auth response survives the switch.
      authGenerationRef.current += 1;
      validationControllerRef.current?.abort();
      void queryClient.cancelQueries();
      queryClient.clear();
      setPrincipal(null);
      window.location.reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [queryClient]);

  const establishSession = useCallback(
    async (tokens: Parameters<typeof toStoredSession>[0], generation: number) => {
      const assertCurrent = () => {
        if (generation !== authGenerationRef.current) {
          throw new DOMException("This sign-in was superseded", "AbortError");
        }
      };
      assertCurrent();
      const supabase = toStoredSession(tokens);
      writeSupabaseSession(supabase);

      const device = await exchangeDeviceForHubToken(supabase.access_token, {
        name: browserDeviceName(),
        platform: "web",
      });
      assertCurrent();
      writeToken(device.hub_token);

      // The hub token is authoritative — pull the live principal now
      // so the UI receives the up-to-date shape instead of guessing it
      // from the Supabase user payload.
      const live = await me();
      assertCurrent();
      writePrincipal(live);
      setPrincipal(live);
    },
    [clearAuthState],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      clearAuthState();
      const generation = authGenerationRef.current;
      await establishSession(await signInWithPassword(email, password), generation);
    },
    [clearAuthState, establishSession],
  );

  const confirmEmail = useCallback(
    async (fragment: string) => {
      clearAuthState();
      const generation = authGenerationRef.current;
      await establishSession(await confirmationSession(fragment), generation);
    },
    [clearAuthState, establishSession],
  );

  const finishSocialSignIn = useCallback(
    async (code: string) => {
      clearAuthState();
      const generation = authGenerationRef.current;
      await establishSession(await exchangeSocialCode(code), generation);
    },
    [clearAuthState, establishSession],
  );

  const signUp = useCallback(
    async (email: string, password: string, legalAcknowledgement?: LegalAcknowledgement) => {
      clearAuthState();
      const generation = authGenerationRef.current;
      const result = await signUpWithPassword(email, password, { legalAcknowledgement });
      if (!result.session) return { awaitingEmailConfirmation: true };
      try {
        await establishSession(result.session, generation);
      } catch {
        throw new Error(
          "Your account was created, but we couldn't open your workspace. Please sign in to try connecting again.",
        );
      }
      return { awaitingEmailConfirmation: false };
    },
    [clearAuthState, establishSession],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    if (
      window.location.pathname !== "/auth/callback" &&
      (params.has("access_token") || params.has("error_code"))
    ) {
      window.location.replace(`/auth/callback${window.location.hash}`);
    }
  }, []);

  const signOut = useCallback(async () => {
    const supabase = readSupabaseSession();
    const hubToken = readToken();
    // Start revocation with captured credentials before wiping browser state.
    // Local sign-out completes immediately even if either server is offline.
    const hubRevocation = hubToken ? signOutHub(hubToken).catch(() => undefined) : Promise.resolve();
    clearAuthState();
    await Promise.all([
      hubRevocation,
      supabase ? signOutSupabase(supabase.access_token) : Promise.resolve(),
    ]);
  }, [clearAuthState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      principal,
      ready,
      validating,
      signIn,
      signUp,
      confirmEmail,
      finishSocialSignIn,
      signOut,
      triggerRevalidate,
    }),
    [principal, ready, validating, signIn, signUp, confirmEmail, finishSocialSignIn, signOut, triggerRevalidate],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an <AuthProvider />");
  }
  return ctx;
}

// ---------------------------------------------------------------------------
// Recovery helpers
// ---------------------------------------------------------------------------

interface RevalidateHandlers {
  /** Wipe BOTH localStorage AND React state — definitive logout. */
  clearAuthState: () => void;
  /** Push the freshly validated principal into React state so the
   *  UI reflects server-side updates without waiting for a refresh. */
  setPrincipal: (principal: Principal | null) => void;
}

async function revalidate(
  signal: AbortSignal,
  refreshLockRef: React.MutableRefObject<Promise<boolean> | null>,
  handlers: RevalidateHandlers,
): Promise<boolean> {
  let supabase = readSupabaseSession();
  const token = readToken();

  // Missing either token or supabase session is an invalid session.
  // Clear any partially cached principal and return so the UI shows
  // "not logged in" state. This handles the case where a previous
  // write failed partway through (e.g., hub_token persisted but
  // principal was never written).
  if (!supabase || !token) {
    const cachedPrincipal = readPrincipal();
    if (cachedPrincipal) {
      handlers.clearAuthState();
    }
    return false;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (supabase.expires_at - nowSeconds < REFRESH_LEEWAY_SECONDS) {
    const refreshed = await singleFlightRefresh(refreshLockRef, supabase.refresh_token, signal);
    signal.throwIfAborted();
    if (!refreshed) {
      handlers.clearAuthState();
      return false;
    }
    supabase = readSupabaseSession();
    if (!supabase) {
      return false;
    }
  }

  // Try /auth/me with the existing hub token. A 401 means the hub
  // rotated its signing material (e.g. hub_jwt_secret changed) — or
  // the user really is logged out. We only clearAuthState after a
  // CONFIRMED 401, not on transient transport failures.
  try {
    const live = await me(signal);
    signal.throwIfAborted();
    writePrincipal(live);
    handlers.setPrincipal(live);
    return true;
  } catch (err) {
    signal.throwIfAborted();
    if (!(err instanceof ApiError) || err.status !== 401) {
      // Network / 5xx: keep cached principal so the next interaction
      // can retry; do NOT clear state on a transport hiccup.
      throw err;
    }
    // Hub rejected our token — re-do the device exchange so we
    // get a fresh hub_token signed with whatever the hub is
    // currently using.
    const current = readSupabaseSession();
    if (!current) {
      handlers.clearAuthState();
      return false;
    }
    const refreshed = await singleFlightRefresh(refreshLockRef, current.refresh_token, signal);
    signal.throwIfAborted();
    if (!refreshed) {
      handlers.clearAuthState();
      return false;
    }
    try {
      const device = await exchangeDeviceForHubToken(
        readSupabaseSession()!.access_token,
        {
          name: browserDeviceName(),
          platform: "web",
        },
        signal,
      );
      signal.throwIfAborted();
      writeToken(device.hub_token);
      const live = await me(signal);
      signal.throwIfAborted();
      writePrincipal(live);
      handlers.setPrincipal(live);
      return true;
    } catch (recoveryError) {
      if (signal.aborted) return false;
      if (!(recoveryError instanceof ApiError) || recoveryError.status !== 401) {
        // The device exchange may already have issued and stored a valid token.
        // Preserve the cached principal on a transport/5xx failure so a temporary
        // outage does not force the user to sign in again.
        throw recoveryError;
      }
      handlers.clearAuthState();
      return false;
    }
  }
}

async function singleFlightRefresh(
  refreshLockRef: React.MutableRefObject<Promise<boolean> | null>,
  refresh_token: string,
  signal?: AbortSignal,
): Promise<boolean> {
  if (refreshLockRef.current) {
    return refreshLockRef.current;
  }
  const promise = (async () => {
    try {
      const tokens = await refreshSession(refresh_token, { signal });
      signal?.throwIfAborted();
      writeSupabaseSession(toStoredSession(tokens));
      return true;
    } catch (err) {
      // Only a confirmed auth rejection invalidates the session.
      // Rate limits, outages, and transport failures preserve the cache.
      if (err instanceof SupabaseAuthError && [400, 401, 403].includes(err.status)) {
        return false;
      }
      throw err;
    }
  })();
  refreshLockRef.current = promise;
  try {
    return await promise;
  } finally {
    refreshLockRef.current = null;
  }
}
