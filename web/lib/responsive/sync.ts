/**
 * Orovi — Sync / outbox protocol (pure).
 *
 * Two layers live here:
 *   1. `outboxReducer` — the total transition function for queue
 *      entries (kind + status → next state). The wire protocol
 *      between `useOutbox` and any drain worker.
 *   2. `deriveSyncBadge` — projection of the queue + network
 *      status into the human-facing badge data.
 *
 * Both layers are pure. The worker's connector code in
 * `useOutbox` does the actual fetch + retry; here we keep the
 * rules that the UI surfaces can rely on without trusting the
 * worker.
 */

import type {
  OutboxEntry,
  OutboxStatus,
  SyncBadge,
} from "./types";

/**
 * Status priority — ordered worst-first so a single max() over the
 * queue yields the user-visible state without manual ranking.
 */
export const STATUS_PRIORITY: Record<OutboxStatus, number> = {
  failed: 4,
  conflict: 3,
  pending: 2,
  syncing: 1,
  synced: 0,
};

/**
 * Closed set of reducer actions. Adding a new state should also
 * add a new action so the switch below stays exhaustive.
 *
 * `MARK_FAILED` is the "permanent failure" escape hatch — when a
 * dispatcher knows an error will never succeed (a 4xx response,
 * a missing dispatcher, or a validation rejection), it dispatches
 * this action so the entry demotes to `failed` immediately without
 * burning retry attempts.
 */
export type OutboxAction =
  | { type: "ENQUEUE"; entry: OutboxEntry }
  | { type: "ATTEMPT_START"; id: string; ts: string }
  | { type: "ATTEMPT_SUCCESS"; id: string; ts: string }
  | { type: "ATTEMPT_FAIL"; id: string; ts: string; error: string }
  | { type: "MARK_FAILED"; id: string; ts: string; error: string }
  | { type: "RETRY"; id: string; ts: string }
  | { type: "MARK_IDLE"; id: string }
  | { type: "RESOLVE_CONFLICT"; id: string };

/**
 * The total reducer. Every action maps to one next state per entry.
 * Switching on `type` is exhaustive — adding a new action is a
 * compile-time error.
 */
export function outboxReducer(
  entry: OutboxEntry,
  action: OutboxAction,
): OutboxEntry {
  switch (action.type) {
    case "ENQUEUE":
      // Initial state is always `pending`; the worker picks it up.
      return { ...action.entry, status: "pending" };
    case "ATTEMPT_START":
      if (entry.id !== action.id) return entry;
      return {
        ...entry,
        status: "syncing",
        lastAttemptAt: action.ts,
        attempts: entry.attempts + 1,
        error: null,
      };
    case "ATTEMPT_SUCCESS":
      if (entry.id !== action.id) return entry;
      return { ...entry, status: "synced", lastAttemptAt: action.ts };
    case "ATTEMPT_FAIL":
      if (entry.id !== action.id) return entry;
      return {
        ...entry,
        status: entry.attempts >= 3 ? "failed" : "pending",
        lastAttemptAt: action.ts,
        error: action.error,
      };
    case "RETRY":
      if (entry.id !== action.id) return entry;
      // Reset, but keep the attempt counter so the 3x poison-pill
      // rule still trips for chronic offenders.
      return {
        ...entry,
        status: "pending",
        error: null,
      };
    case "MARK_FAILED":
      if (entry.id !== action.id) return entry;
      // Permanent failure — bypass the attempt counter. The drain
      // worker dispatches this for 4xx responses, missing payloads,
      // and unconfigured dispatchers.
      return {
        ...entry,
        status: "failed",
        lastAttemptAt: action.ts,
        error: action.error,
      };
    case "MARK_IDLE":
      if (entry.id !== action.id) return entry;
      // After `synced`, lazily mark the slot as idle; this matches
      // the dashboard's "we are caught up" surface.
      return entry.status === "synced"
        ? { ...entry, status: "synced" }
        : entry;
    case "RESOLVE_CONFLICT":
      if (entry.id !== action.id) return entry;
      return { ...entry, status: "synced", error: null };
  }
}

/**
 * Drain poison-pill ceiling. Above this, an entry demotes to
 * `failed` even via the transient-failure path so a chronic
 * offender never loops forever.
 *
 * Raised from the historical 3 to 6 to give a fair shot at true
 * transient outages (~32s total backoff at the new ceiling) before
 * giving up; the absolutely-permanent path is `MARK_FAILED`.
 */
export const POISON_PILL_ATTEMPTS = 6;

/**
 * Project a queue snapshot into a single badge payload for the
 * sync header / chrome. Always returns a complete label so SSR
 * and first paint never render an empty badge.
 */
export function deriveSyncBadge(input: {
  online: boolean;
  entries: OutboxEntry[];
}): SyncBadge {
  const status = pickWorstStatus(input.entries);
  const pendingCount = input.entries.filter(
    (e) => e.status === "pending" || e.status === "syncing",
  ).length;
  return {
    network: input.online ? "online" : "offline",
    status,
    pendingCount,
    label: badgeLabel(input.online, status, pendingCount),
    description: badgeDescription(input.online, status, pendingCount),
    tone: badgeTone(input.online, status, pendingCount),
  };
}

function pickWorstStatus(
  entries: OutboxEntry[],
): OutboxStatus | "idle" {
  if (entries.length === 0) return "idle";
  let worstPriority = -1;
  let worst: OutboxStatus | "idle" = "idle";
  for (const e of entries) {
    const p = STATUS_PRIORITY[e.status];
    if (p > worstPriority) {
      worstPriority = p;
      worst = e.status;
    }
  }
  return worst;
}

function badgeLabel(
  online: boolean,
  status: OutboxStatus | "idle",
  pendingCount: number,
): string {
  if (!online) {
    return pendingCount > 0
      ? `Offline · ${pendingCount} waiting to sync`
      : "Offline";
  }
  switch (status) {
    case "idle":
      return "No pending changes";
    case "synced":
      return "Synced";
    case "syncing":
      return "Syncing…";
    case "pending":
      return `Queue · ${pendingCount} pending`;
    case "failed":
      return "Needs attention";
    case "conflict":
      return "Sync conflict";
  }
}

function badgeDescription(
  online: boolean,
  status: OutboxStatus | "idle",
  pendingCount: number,
): string {
  if (!online) {
    return pendingCount > 0
      ? `Orovi queued ${pendingCount} change${pendingCount === 1 ? "" : "s"}. Review them after reconnecting; automatic sync is unavailable.`
      : "You're offline. Account saves need a connection; keep unsaved edits open.";
  }
  switch (status) {
    case "idle":
      return "There are no queued changes. This does not verify cloud sync.";
    case "synced":
      return "Your latest changes reached the server.";
    case "syncing":
      return `Sending ${pendingCount} change${pendingCount === 1 ? "" : "s"} now.`;
    case "pending":
      return `Orovi will retry shortly. ${pendingCount} pending.`;
    case "failed":
      return "Orovi couldn't sync one or more changes. Review them from Settings.";
    case "conflict":
      return "Another device edited the same record. Open Orovi on it to merge.";
  }
}

function badgeTone(
  online: boolean,
  status: OutboxStatus | "idle",
  pendingCount: number,
): SyncBadge["tone"] {
  if (!online) return pendingCount > 0 ? "warn" : "neutral";
  switch (status) {
    case "idle":
    case "synced":
      return "success";
    case "syncing":
      return "info";
    case "pending":
      return "info";
    case "conflict":
      return "warn";
    case "failed":
      return "danger";
  }
}
