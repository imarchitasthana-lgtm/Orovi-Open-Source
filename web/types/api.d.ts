/**
 * Orovi API contracts.
 *
 * Mirrors the backend's response envelope (ADR-007). Every JSON
 * response is one of two shapes:
 *
 *   Success:  { data: T }
 *   Failure:  { error: { code, message, details } }
 *
 * The frontend's API client decodes both into either the typed
 * payload or a typed `OroviApiError`. TanStack Query never sees the
 * raw envelope — only the resolved value or the thrown error.
 */

export type EnvelopedSuccess<T> = { data: T };
export type EnvelopedFailure = {
  error: {
    code: OroviErrorCode;
    message: string;
    details: unknown;
  };
};
export type Envelope<T> = EnvelopedSuccess<T> | EnvelopedFailure;

/**
 * Backend-published stable error codes (ADR-007, ADR-012).
 *
 * Branching on these (not on `message`) is the contract. Adding a
 * new code is non-breaking; renaming or removing one is breaking.
 */
export type OroviErrorCode =
  | "missing_token"
  | "invalid_token"
  | "user_token_required"
  | "task_not_found"
  | "conversation_not_found"
  | "memory_not_found"
  | "journal_entry_not_found"
  | "journal_revision_conflict"
  | "validation_error"
  | "ai_unavailable"
  | "ai_timeout"
  | "ai_unexpected_error"
  | "http_error"
  | "internal_error";

export interface PaginatedList<T> {
  data: T[];
  next_cursor: string | null;
}
