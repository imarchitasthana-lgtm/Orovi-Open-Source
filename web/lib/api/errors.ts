import type { OroviErrorCode } from "@/types/api";

/**
 * Orovi API client — typed error.
 *
 * Thrown by `apiCall` when the server returns a failure envelope or
 * a network error prevents reaching the server. Carries the stable
 * `code` (ADR-007) so consumers branch on identifiers, never on
 * human-readable message text.
 *
 * Categories direct UX behaviour:
 *   - `RETRIABLE` — provider outage, 5xx, network blip. Auto-retry.
 *   - `AUTH`      — token problem. Force re-auth.
 *   - `CLIENT`    — 4xx that the user can correct (validation, 404).
 */
export type ApiErrorCategory = "RETRIABLE" | "AUTH" | "CLIENT";

export class ApiError extends Error {
  readonly code: OroviErrorCode | "network" | "aborted";
  readonly category: ApiErrorCategory;
  readonly status: number;
  readonly details: unknown;
  readonly requestId: string | null;

  constructor(opts: {
    code: ApiError["code"];
    category: ApiErrorCategory;
    message: string;
    status: number;
    details?: unknown;
    requestId?: string | null;
  }) {
    super(opts.message);
    this.name = "ApiError";
    this.code = opts.code;
    this.category = opts.category;
    this.status = opts.status;
    this.details = opts.details ?? null;
    this.requestId = opts.requestId ?? null;
  }
}

const CATEGORY_BY_CODE: Record<OroviErrorCode, ApiErrorCategory> = {
  missing_token: "AUTH",
  invalid_token: "AUTH",
  user_token_required: "AUTH",
  task_not_found: "CLIENT",
  conversation_not_found: "CLIENT",
  memory_not_found: "CLIENT",
  journal_entry_not_found: "CLIENT",
  journal_revision_conflict: "CLIENT",
  validation_error: "CLIENT",
  ai_unavailable: "RETRIABLE",
  ai_timeout: "RETRIABLE",
  ai_unexpected_error: "RETRIABLE",
  http_error: "CLIENT",
  internal_error: "RETRIABLE",
};

export function categoryFor(code: OroviErrorCode): ApiErrorCategory {
  return CATEGORY_BY_CODE[code];
}
