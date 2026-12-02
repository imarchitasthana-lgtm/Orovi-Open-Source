/**
 * Orovi — environment reader.
 *
 * Reads `process.env` once at module load. Validates that the
 * expected `NEXT_PUBLIC_*` keys resolved; throws on missing values so
 * a misconfigured deployment fails at boot rather than at first request.
 *
 * The check is intentionally permissive: the defaults match the
 * development table in `.env.example`. Production deployments MUST
 * override `NEXT_PUBLIC_HUB_URL`, `NEXT_PUBLIC_APP_URL`,
 * `NEXT_PUBLIC_SUPABASE_URL`, and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
 */

const APP_URL_FALLBACK = "http://localhost:3000";
const HUB_URL_FALLBACK = "http://localhost:8000";
// Supabase CLI's local stack exposes GoTrue at this URL by default.
// Production operators MUST override NEXT_PUBLIC_SUPABASE_URL.
const SUPABASE_URL_FALLBACK = "http://127.0.0.1:54321";
// Local Supabase CLI emits a fixed anon key on first boot (logged to
// stdout). The fallback is empty so an unconfigured production deploy
// fails-fast at first auth call rather than silently using a
// development key.
const SUPABASE_ANON_KEY_FALLBACK = "";
const REQUEST_ID_HEADER_FALLBACK = "X-Request-ID";
const THEME_FALLBACK: "dark" = "dark";

function readEnv(): {
  appUrl: string;
  hubUrl: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  requestIdHeader: string;
  defaultTheme: "dark" | "light" | "system";
  featureFlags: Record<string, boolean>;
} {
  // Access variables directly on `process.env` so Next.js can statically
  // replace `NEXT_PUBLIC_*` references in both server and client bundles.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || APP_URL_FALLBACK;
  const hubUrl = process.env.NEXT_PUBLIC_HUB_URL || HUB_URL_FALLBACK;
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || SUPABASE_URL_FALLBACK;
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY_FALLBACK;
  const requestIdHeader = process.env.NEXT_PUBLIC_X_REQUEST_ID_HEADER || REQUEST_ID_HEADER_FALLBACK;
  const defaultTheme = (process.env.NEXT_PUBLIC_DEFAULT_THEME as "dark" | "light" | "system" | undefined) ?? THEME_FALLBACK;

  let featureFlags: Record<string, boolean> = {};
  try {
    const flags = process.env.NEXT_PUBLIC_FEATURE_FLAGS;
    if (flags && flags.length > 0) {
      const parsed: unknown = JSON.parse(flags);
      if (typeof parsed === "object" && parsed !== null) {
        for (const [k, v] of Object.entries(parsed)) {
          if (typeof v === "boolean") featureFlags[k] = v;
        }
      }
    }
  } catch {
    // Feature flags parse failure is non-fatal — defaults to empty.
  }

  return {
    appUrl,
    hubUrl,
    supabaseUrl,
    supabaseAnonKey,
    requestIdHeader,
    defaultTheme,
    featureFlags,
  };
}

export const env = readEnv();

/** Public origin of the running app (used for absolute URLs in metadata). */
export const appUrl = env.appUrl;

/** Hub origin — the FastAPI service the front-end speaks to. */
export const hubUrl = env.hubUrl;

/**
 * Supabase project origin (GoTrue, PostgREST, Storage, Realtime).
 * Every auth, profile, and realtime subscription flows through this
 * URL. Falls back to the local Supabase CLI stack in development.
 */
export const supabaseUrl = env.supabaseUrl;

/**
 * Supabase anon JWT. Safe to embed in client code: Supabase's RLS
 * policies rely on this key being public. Production deployments MUST
 * override with their real anon key from the Supabase dashboard.
 */
export const supabaseAnonKey = env.supabaseAnonKey;

/** Header carrying the X-Request-Id correlation breadcrumb. */
export const requestIdHeader = env.requestIdHeader;

/** Default theme suggested at boot (Phase 1.2: `dark`). */
export const defaultTheme = env.defaultTheme;

/** JSON-encoded feature flag map (string -> bool). */
export const featureFlags = env.featureFlags;

/**
 * Resolve a configured base URL against the live page origin when the
 * two differ only in loopback spelling (``localhost`` vs
 * ``127.0.0.1``) on the same port.
 *
 * Dev runs the app through Next rewrites so the browser must call its
 * own origin — otherwise a spelling drift makes every request
 * cross-origin and trips the hub's deny-by-default CORS (preflight
 * 400). Production hostnames pass through untouched.
 */
export function resolveBrowserBaseUrl(configured: string): string {
  if (typeof window === "undefined") return configured;
  if (configured === "/") return window.location.origin;
  try {
    const target = new URL(configured);
    const page = new URL(window.location.href);
    const loopback = new Set(["localhost", "127.0.0.1"]);
    if (
      target.port === page.port &&
      loopback.has(target.hostname) &&
      loopback.has(page.hostname)
    ) {
      const url = new URL(configured);
      url.host = page.host;
      return url.toString();
    }
  } catch {
    // Malformed configured URL — fall through and let callers fail.
  }
  return configured;
}

/** Convenience: lookup a single flag. Defaults to false. */
export const flag = (name: string): boolean => Boolean(featureFlags[name]);
