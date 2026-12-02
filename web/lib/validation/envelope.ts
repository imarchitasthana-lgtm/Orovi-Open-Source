import { z } from "zod";

import type { OroviErrorCode } from "@/types/api";

/**
 * Orovi API response envelopes.
 *
 * Mirrors `hub/src/orovi/presentation/api/responses.py` (ADR-007).
 * Every successful response is `{ data: T }`; every failure is
 * `{ error: { code, message, details } }`. We use Zod here so the
 * shape is parsed once at the network boundary and TypeScript can
 * infer the typed payload from a single source of truth.
 */

const oroviErrorCodes = [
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
] as const satisfies readonly OroviErrorCode[];

export const envelopeErrorSchema = z.object({
  error: z.object({
    code: z.enum(oroviErrorCodes),
    message: z.string(),
    details: z.unknown(),
  }),
});

/** Build a success-envelope schema for a given `T`. */
export function envelopeSuccessSchema<T extends z.ZodTypeAny>(payload: T) {
  return z.object({ data: payload }) as unknown as z.ZodType<{ data: z.infer<T> }>;
}

/** Build a Zod union that accepts either a success or a failure envelope. */
export function envelopeSchema<T extends z.ZodTypeAny>(payload: T) {
  return z.union([envelopeSuccessSchema(payload), envelopeErrorSchema]);
}

/** Type-level helpers (these need not run Zod). */
export type SuccessEnvelope<T> = { data: T };
export type FailureEnvelope = z.infer<typeof envelopeErrorSchema>;
