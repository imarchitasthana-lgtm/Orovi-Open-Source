import { z } from "zod";

/**
 * Common validation schemas.
 *
 * Reused Zod primitives feature forms depend on. Lives here so a
 * new feature doesn't redefine a slightly different `cursor` schema.
 */

/** Opaque pagination cursor — base64url string returned by the backend. */
export const paginationCursorSchema = z
  .string()
  .min(1)
  .max(2048)
  .regex(/^[A-Za-z0-9_-]+$/u, "Cursor must be base64url");

/** ISO 8601 date string parser (`YYYY-MM-DD`). */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/u, "Date must be ISO 8601 (YYYY-MM-DD)")
  .refine((s) => !Number.isNaN(Date.parse(s)), "Date is not a real day");

/** ISO 8601 date-time string parser. */
export const isoDateTimeSchema = z
  .string()
  .datetime({ offset: true })
  .or(
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/u),
  );
