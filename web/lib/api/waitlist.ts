import { z } from "zod";

import { queryKeys } from "@/lib/api/query-keys";

/** Public waitlist requests persist through the hub; never simulated in local storage. */

/** Accepted email — trimmed, lowercased, RFC-ish via Zod's email check. */
export const waitlistEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That address is too long to be real.")
  .email("Enter a valid email address.");

export type WaitlistOutcome =
  { ok: true; alreadyJoined: boolean; email: string } | { ok: false; message: string };

/**
 /** Submit an email to the waitlist (marketing landing page).
  *
  * Returns `alreadyJoined: true` (idempotent — no duplicate row) when
  * the address was already captured. Validation failures return
  * `{ ok: false, message }` with copy suitable for `<InlineError>`.
  */
export async function submitWaitlistEmail(rawEmail: string): Promise<WaitlistOutcome> {
  const parsed = waitlistEmailSchema.safeParse(rawEmail);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue?.message ?? "Enter a valid email address." };
  }
  const email = parsed.data;
  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email }),
      credentials: "include",
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return { ok: false, message: body.message ?? `Server error (${response.status})` };
    }
    const result = await response.json();
    // Handle both old and new response formats
    const alreadyJoined =
      result.alreadyRegistered === true ||
      result.alreadyJoined === true ||
      result.already_exists === true;
    return { ok: true, alreadyJoined, email };
  } catch {
    return { ok: false, message: "Could not reach the server. Please try again." };
  }
}

/** ---- Live waitlist count (for /waitlist page) ---- */

const waitlistCountSchema = z.object({ count: z.number().int().nonnegative() });

export type WaitlistCount = z.infer<typeof waitlistCountSchema>;

/** GET /api/waitlist/count — how many people are on the list. */
export async function getWaitlistCount(signal?: AbortSignal): Promise<WaitlistCount> {
  const res = await fetch("/api/waitlist/count", { signal });
  if (!res.ok) return { count: 0 };
  const parsed = waitlistCountSchema.safeParse(await res.json());
  return parsed.success ? parsed.data : { count: 0 };
}

export const waitlistCountQueryKey = queryKeys.waitlist.count();
