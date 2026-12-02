import type { z } from "zod";

import { requestIdHeader, hubUrl, resolveBrowserBaseUrl } from "@/config/env";
import { authHeader as defaultAuthHeader } from "@/lib/auth/session";
import { requestId as generateRequestId } from "@/lib/utils/id";
import { envelopeSuccessSchema } from "@/lib/validation/envelope";

import { ApiError, categoryFor } from "./errors";
import type { OroviErrorCode } from "@/types/api";

/**
 * Orovi API client.
 *
 * Orchester:
 *   1. Resolve a base URL — `hubUrl` if no rewrite is configured.
 *   2. Generate / inherit a request id (the X-Request-Id correlation
 *      breadcrumb; the server echoes whatever we send so retries
 *      reuse the same id and chain traces).
 *   3. Issue a `fetch` with credentials included.
 *   4. Inspect the `Content-Type`; JSON envelopes parse via Zod so a
 *      shape-drift surfaces as a typed error instead of a runtime crash.
 *   5. On failure envelope, throw `ApiError` carrying a stable code.
 *
 * Reads retry once on transient failures. Writes are never replayed:
 * a lost response does not mean the server failed to save the change.
 */
export interface ApiCallOptions<T> {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  schema: z.ZodType<T, unknown>;
  signal?: AbortSignal;
  /**
   * Override the X-Request-Id for this call (e.g. propagate a server-
   * generated id from a previous response header for retry chaining).
   */
  requestId?: string;
  /**
   * Test-only hook for overriding how the Authorization header is
   * constructed. Defaults to ``authHeader()`` from
   * ``@/lib/auth/session`` which reads the token from
   * ``localStorage``. Tests that don't want to mock the whole
   * session module can pass a static function.
   */
  authHeaderProvider?: () => Record<string, string>;
  /** Total JSON request deadline, including body parsing and recovery. */
  timeoutMs?: number;
  /**
   * Optional callback fired when a 401/403 AUTH error is encountered.
   * The auth provider registers itself here to trigger token refresh
   * and retry the failed query via TanStack Query.
   */
  onAuthError?: () => Promise<void>;
}

export interface ApiCallRawOptions {
  path: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal;
  requestId?: string;
  headers?: Record<string, string>;
  authHeaderProvider?: () => Record<string, string>;
  /** Total JSON request deadline, including body parsing and recovery. */
  timeoutMs?: number;
}

const RETRIABLE_RETRY_DELAY_MS = 250;

export async function apiCall<T>(opts: ApiCallOptions<T>): Promise<T> {
  const envelope = await fetchRaw(opts);
  const parsed = envelopeSuccessSchema(opts.schema).safeParse(envelope);
  if (!parsed.success) {
    throw new ApiError({
      code: "internal_error",
      category: "CLIENT",
      message: "Server returned an unexpected envelope",
      status: 200,
      details: parsed.error.flatten(),
    });
  }
  return parsed.data.data;
}

export async function apiCallWithAuthRetry<T>(opts: ApiCallOptions<T>): Promise<T> {
  try {
    return await apiCall(opts);
  } catch (err) {
    if (err instanceof ApiError && err.category === "AUTH" && _authErrorHandler) {
      // Trigger token refresh via auth provider
      await _authErrorHandler();
      // Retry the original request once after refresh
      return await apiCall(opts);
    }
    throw err;
  }
}

/**
 * Lower-level fetch returning the parsed JSON envelope. Use this for
 * endpoints where the response shape is dynamic or where you need to
 * inspect the raw response before committing to a schema.
 */
export async function fetchRaw(opts: ApiCallRawOptions): Promise<unknown> {
  // A request id is a tracing breadcrumb, not an idempotency guarantee.
  const id = opts.requestId ?? generateRequestId();
  const controller = new AbortController();
  const callerSignal = opts.signal;
  const timeoutMs = opts.timeoutMs ?? 15_000;
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0) {
    throw new RangeError("timeoutMs must be a finite non-negative number");
  }
  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal?.aborted) onCallerAbort();
  else callerSignal?.addEventListener("abort", onCallerAbort, { once: true });
  const timer = setTimeout(() => {
    controller.abort(new DOMException("Request timed out", "TimeoutError"));
  }, timeoutMs);
  let onAbort: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(controller.signal.reason);
    if (controller.signal.aborted) onAbort();
    else controller.signal.addEventListener("abort", onAbort, { once: true });
  });
  const fetcher = async () => {
    controller.signal.throwIfAborted();
    const response = await fetchStream({ ...opts, requestId: id, signal: controller.signal });
    return processResponse(response, id);
  };
  try {
    const operation = (opts.method ?? "GET") === "GET"
      ? performWithRetry(fetcher, controller.signal)
      : fetcher();
    return await Promise.race([operation, aborted]);
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
    controller.signal.removeEventListener("abort", onAbort);
  }
}

/**
 * Lowest-level fetch returning the raw `Response` object. Use this for
 * streaming endpoints (NDJSON chat) where the caller consumes the body
 * incrementally. The caller is responsible for reading and decoding.
 */
export async function fetchStream(opts: ApiCallRawOptions): Promise<Response> {
  const url = buildUrl(opts.path, opts.query);
  const id = opts.requestId ?? generateRequestId();
  const auth = (opts.authHeaderProvider ?? defaultAuthHeader)();
  return fetch(url, {
    method: opts.method ?? "GET",
    headers: {
      Accept: "application/json",
      ...(opts.body !== undefined ? { "Content-Type": "application/json" } : {}),
      [requestIdHeader]: id,
      ...auth,
      ...(opts.headers ?? {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
    credentials: "include",
    signal: opts.signal,
  });
}

async function performWithRetry<T>(
  fetcher: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  try {
    return await fetcher();
  } catch (err) {
    if (signal?.aborted) throw err;
    // Retry retriable API errors (5xx, cold-start envelopes) and low-level
    // network failures (TypeError from fetch). TanStack Query still owns
    // the higher-level retry policy; this is a single cold-start safety net.
    if ((err instanceof ApiError && err.category === "RETRIABLE") || err instanceof TypeError) {
      await delay(RETRIABLE_RETRY_DELAY_MS + Math.floor(Math.random() * 100), signal);
      signal?.throwIfAborted();
      return fetcher();
    }
    throw err;
  }
}

async function processResponse(response: Response, id: string): Promise<unknown> {
  if (response.status === 204) return null;

  const contentType = response.headers.get("Content-Type") ?? "";
  const isJson = contentType.includes("application/json");
  const parsed: unknown = isJson ? await safeJson(response) : await response.text();

  if (response.ok) {
    return parsed;
  }

  throw envelopeToApiError(parsed, response.status, id);
}

async function safeJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function envelopeToApiError(parsed: unknown, status: number, id: string): ApiError {
  if (
    parsed !== null &&
    typeof parsed === "object" &&
    "error" in parsed &&
    parsed.error !== null &&
    typeof parsed.error === "object"
  ) {
    const e = parsed.error as { code?: string; message?: string; details?: unknown };
    const knownCodes: string[] = [
      "missing_token",
      "invalid_token",
      "user_token_required",
      "task_not_found",
      "conversation_not_found",
      "memory_not_found",
      "journal_entry_not_found",
      "journal_revision_conflict",
      "validation_error",
      "ai_unavailable",
      "ai_timeout",
      "ai_unexpected_error",
      "http_error",
      "internal_error",
    ];
    const code = typeof e.code === "string" && (knownCodes as readonly string[]).includes(e.code)
      ? (e.code as ApiError["code"] & string)
      : ("http_error" as const);
    const category =
      code === "http_error"
        ? guessCategoryFromStatus(status)
        : code === "network" || code === "aborted"
          ? "RETRIABLE"
          : categoryFor(code as OroviErrorCode);
    return new ApiError({
      code,
      category,
      message: typeof e.message === "string" ? e.message : "Request failed",
      status,
      details: e.details,
      requestId: id,
    });
  }

  if (status >= 500) {
    return new ApiError({
      code: "internal_error",
      category: "RETRIABLE",
      message: "Server error",
      status,
      requestId: id,
    });
  }

  return new ApiError({
    code: "http_error",
    category: guessCategoryFromStatus(status),
    message: typeof parsed === "string" ? parsed : `HTTP ${status}`,
    status,
    requestId: id,
  });
}

function guessCategoryFromStatus(status: number): ApiError["category"] {
  if (status === 0) return "RETRIABLE";
  if (status >= 500) return "RETRIABLE";
  if (status === 401 || status === 403) return "AUTH";
  return "CLIENT";
}

function buildUrl(path: string, query: ApiCallRawOptions["query"]): string {
  // Resolve against the page origin when the configured hub URL
  // differs only in loopback spelling (localhost vs 127.0.0.1) — the
  // rewrite proxies /api/v1/* server-side, so the browser must stay
  // same-origin to avoid CORS preflights.
  const base = path.startsWith("http") ? new URL(path) : new URL(path, resolveBrowserBaseUrl(hubUrl));
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined) continue;
      base.searchParams.set(k, String(v));
    }
  }
  return base.toString();
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) { reject(signal.reason); return; }
    const onAbort = () => { clearTimeout(timer); reject(signal?.reason); };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** Internal callback set by AuthProvider to handle 401/403 errors. */
let _authErrorHandler: (() => Promise<void>) | null = null;

/** Register the auth provider's revalidate function. Called once at app startup. */
export function registerAuthErrorHandler(handler: () => Promise<void>) {
  _authErrorHandler = handler;
}

/** Clear the auth error handler (e.g. on sign out). */
export function clearAuthErrorHandler() {
  _authErrorHandler = null;
}
