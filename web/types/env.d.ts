/**
 * Orovi — typed environment variables.
 *
 * `NEXT_PUBLIC_*` are exposed to the browser; everything else is
 * server-only. Zipping these into a typed contract means the app
 * boots with strict TypeScript so a missing variable is a compile
 * error rather than a runtime `undefined`.
 */
declare namespace NodeJS {
  interface ProcessEnv {
    /** Public origin of the running app. */
    NEXT_PUBLIC_APP_URL?: string;
    /** Hub origin — the FastAPI service the front-end speaks to. */
    NEXT_PUBLIC_HUB_URL?: string;
    /** Header carrying the X-Request-Id correlation breadcrumb. */
    NEXT_PUBLIC_X_REQUEST_ID_HEADER?: string;
    /** Default theme at boot. */
    NEXT_PUBLIC_DEFAULT_THEME?: "dark" | "light" | "system";
    /** JSON-encoded feature flag map. */
    NEXT_PUBLIC_FEATURE_FLAGS?: string;
    /** Internal rewrite target for /api/v1/* requests. */
    HUB_INTERNAL_URL?: string;
  }
}

/** @deprecated Keep the Vite-shaped contract for backwards compatibility. Prefer `process.env`. */
interface ImportMetaEnv {
  readonly NEXT_PUBLIC_APP_URL: string;
  readonly NEXT_PUBLIC_HUB_URL: string;
  readonly NEXT_PUBLIC_X_REQUEST_ID_HEADER: string;
  readonly NEXT_PUBLIC_DEFAULT_THEME: "dark" | "light" | "system";
  readonly NEXT_PUBLIC_FEATURE_FLAGS: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
