/**
 * Orovi — Outbox drain helpers (pure).
 *
 * Three layers live here:
 *   1. `calculateBackoff` — exponential backoff with optional jitter.
 *   2. `classifyRetry` / `isEligible` — pure eligibility + retry
 *      classification. The drain worker uses these without owning
 *      any storage.
 *   3. `defaultDispatcher` / `Dispatcher` — maps `OutboxKind` → a real
 *      hub call for the pillars that have one (tasks, journal) and a
 *      permanent, visible failure for kinds with no hub surface yet.
 *
 * The worker hook in `useOutboxDrain` consumes these — the helpers
 * here are pure so they can be tested without a DOM.
 */

import { getJournalToday, saveJournal } from "@/lib/api/journal";
import { createTask } from "@/lib/api/tasks";
import type { OutboxKind } from "./types";

/* --------------------------------------------------------------------- *
 * Backoff math
 * --------------------------------------------------------------------- */

const MAX_BACKOFF_MS = 30_000;
const BASE_BACKOFF_MS = 500;

/**
 * Exponential backoff with optional jitter. The drain worker calls
 * this with `attempts` — the count of times we've already tried this
 * entry. The formula is `min(30s, 500ms * 2^(attempts-1))`.
 *
 * Pass `{ jitter: false }` for deterministic values (used by
 * `isEligible` and tests).
 */
export function calculateBackoff(
  attempts: number,
  options: { jitter?: boolean } = {},
): number {
  if (!Number.isFinite(attempts) || attempts <= 0) return 0;
  const { jitter = true } = options;
  const raw = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, attempts - 1));
  if (!jitter) return raw;
  const window = raw * 0.2; // ±20% jitter
  return Math.max(0, Math.floor(raw - window + Math.random() * (window * 2)));
}

/* --------------------------------------------------------------------- *
 * Retry classification
 * --------------------------------------------------------------------- */

/**
 * Network exceptions (status === undefined) → retry.
 * 408 / 425 / 429 → retry (rate limit / timeout / too-early).
 * Other 4xx → permanent fail (the caller is wrong; retries won't help).
 * 5xx → retry (transient server fault).
 */
export function classifyRetry(
  status: number | undefined,
  error?: unknown,
): boolean {
  // Network error — `fetch` throws TypeError("Failed to fetch").
  if (status === undefined) {
    if (error instanceof Error && /abort/i.test(error.message)) return false;
    return true;
  }
  if (status === 408 || status === 425 || status === 429) return true;
  if (status >= 500 && status < 600) return true;
  if (status >= 400 && status < 500) return false;
  return true;
}

/* --------------------------------------------------------------------- *
 * Result + Dispatcher contract
 * --------------------------------------------------------------------- */

export interface DrainOk {
  ok: true;
}

export interface DrainFailed {
  ok: false;
  retry: boolean;
  error: string;
}

export type DrainResult = DrainOk | DrainFailed;

export type Dispatcher = (
  kind: OutboxKind,
  payload: Record<string, unknown>,
  idempotencyKey: string,
) => Promise<DrainResult>;

/* --------------------------------------------------------------------- *
 * defaultDispatcher — real routing for `dashboard.update`, explicit
 * not-configured failures for the rest of the closed set
 * --------------------------------------------------------------------- */

interface HttpErrorLike {
  status?: number;
  message?: string;
}

function isHttpErrorLike(err: unknown): err is HttpErrorLike {
  return typeof err === "object" && err !== null;
}

function statusOf(err: unknown): number | undefined {
  if (!isHttpErrorLike(err)) return undefined;
  const s = err.status;
  return typeof s === "number" ? s : undefined;
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return String(err);
  }
}

/**
 * Task-create payload from the capture composer:
 * ``{title, notes?, deadline?, durationMinutes?, tags?, capturedAt?}``.
 */
function taskInputFromCapture(payload: Record<string, unknown>) {
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  const deadline =
    typeof payload.deadline === "string" && payload.deadline
      ? payload.deadline
      : null;
  const durationMinutes =
    typeof payload.durationMinutes === "number" && payload.durationMinutes > 0
      ? payload.durationMinutes
      : null;
  const description =
    typeof payload.notes === "string" && payload.notes.trim()
      ? payload.notes.trim()
      : null;
  return {
    title,
    description,
    task_type: "personal",
    deadline,
    estimated_minutes: durationMinutes,
  };
}

export const defaultDispatcher: Dispatcher = async (kind, payload, _idemp) => {
  switch (kind) {
    case "task.create": {
      const title = typeof payload.title === "string" ? payload.title.trim() : "";
      if (title.length < 2) {
        return {
          ok: false,
          retry: false,
          error: "task.create requires a payload.title of at least 2 characters",
        };
      }
      try {
        const input = taskInputFromCapture(payload);
        await createTask(input);
        return { ok: true };
      } catch (err) {
        const status = statusOf(err);
        return { ok: false, retry: classifyRetry(status, err), error: messageOf(err) };
      }
    }
    case "journal.create": {
      const title = typeof payload.title === "string" ? payload.title.trim() : "";
      if (!title) {
        return {
          ok: false,
          retry: false,
          error: "journal.create requires a payload.title",
        };
      }
      try {
        // The journal is one note per day: append the capture to
        // today's entry so nothing the user wrote is dropped.
        const today = await getJournalToday();
        const prefix = (today.content ?? "").trim();
        const content = prefix ? `${prefix}\n\n${title}` : title;
        await saveJournal(today.id, {
          content,
          revision_id: typeof today.revision_id === "number" ? today.revision_id : null,
        });
        return { ok: true };
      } catch (err) {
        const status = statusOf(err);
        return { ok: false, retry: classifyRetry(status, err), error: messageOf(err) };
      }
    }
    case "dashboard.update": {
      const state = (payload as { state?: unknown }).state;
      if (!state || typeof state !== "object") {
        return { ok: false, retry: false, error: "dashboard.update requires payload.state" };
      }
      return { ok: false, retry: false, error: "Dashboard cloud sync is not available yet. Layouts are saved on this browser." };
    }
    default:
      // task.update, note.create, goal.update, calendar.update, and
      // any future kind have no hub surface yet. Failing permanently
      // and visibly (the entry lands in the failures review) beats
      // silently pretending the write happened.
      return {
        ok: false,
        retry: false,
        error: `kind=${kind} has no hub surface yet — nothing was sent`,
      };
  }
};

/* --------------------------------------------------------------------- *
 * Eligibility — has the entry cooled down enough to retry?
 *
 * Pure: `lastAttemptAt + calculateDeterministicBackoff(attempts)` is
 * the fixed baseline the worker honors. Jitter in scheduling is
 * acceptable; eligibility rules must not depend on Math.random so
 * two devices behave the same.
 * --------------------------------------------------------------------- */

export interface EntryLike {
  status: string;
  attempts: number;
  lastAttemptAt: string | null;
}

export function isEligible(entry: EntryLike, nowMs: number = Date.now()): boolean {
  if (entry.status !== "pending") return false;
  if (entry.lastAttemptAt === null) return true;
  const last = Date.parse(entry.lastAttemptAt);
  if (!Number.isFinite(last)) return true;
  const cooldown = calculateBackoff(entry.attempts, { jitter: false });
  return nowMs - last >= cooldown;
}

/* --------------------------------------------------------------------- *
 * Threshold re-export — the worker and tests want a single source.
 * --------------------------------------------------------------------- */

export { POISON_PILL_ATTEMPTS } from "./sync";
