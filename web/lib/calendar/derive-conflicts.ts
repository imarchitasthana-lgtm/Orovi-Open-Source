import type { CalendarEvent } from "@/lib/api/calendar";
import type { CalendarConflict } from "./types";

/**
 * Orovi — calendar conflicts.
 *
 * Pure, deterministic. For every unordered pair of events, computes
 * the overlap in minutes. Each overlap becomes a `CalendarConflict`
 * with a `recommended_to_move` nomination that prefers the
 * lower-priority event (personal/reminder lose to meetings,
 * school_work wins over personal, etc.).
 *
 * Calibration anchors (matched by tests):
 *   PRIORITY_ORDER = meeting > school_work > appointment > class > blocked > personal > reminder
 *   recommended_to_move = the lower-priority side
 *   pair-id is a stable hash of the two ids so render order is deterministic
 */

const MS_PER_MINUTE = 60 * 1000;

const PRIORITY: Record<CalendarEvent["kind"], number> = {
  meeting: 7,
  school_work: 6,
  appointment: 5,
  class: 4,
  blocked: 3,
  personal: 2,
  reminder: 1,
};

function pairKey(a: CalendarEvent, b: CalendarEvent): { id: string; primary: CalendarEvent; overlap: CalendarEvent } {
  // Always store `primary` as the higher-priority event so the UI
  // can render "move the other" nomenclature consistently.
  const primaryFirst = PRIORITY[a.kind] >= PRIORITY[b.kind];
  return {
    id: `conflict-${minStr(a.id, b.id)}-${maxStr(a.id, b.id)}`,
    primary: primaryFirst ? a : b,
    overlap: primaryFirst ? b : a,
  };
}

function minStr(a: string, b: string): string {
  return a < b ? a : b;
}
function maxStr(a: string, b: string): string {
  return a < b ? b : a;
}

function overlaps(a: CalendarEvent, b: CalendarEvent): number {
  const sA = new Date(a.start_at).getTime();
  const eA = new Date(a.end_at).getTime();
  const sB = new Date(b.start_at).getTime();
  const eB = new Date(b.end_at).getTime();
  if (Number.isNaN(sA) || Number.isNaN(eA) || Number.isNaN(sB) || Number.isNaN(eB)) return 0;
  const start = Math.max(sA, sB);
  const end = Math.min(eA, eB);
  if (end <= start) return 0;
  return Math.round((end - start) / MS_PER_MINUTE);
}

export function findConflicts(events: CalendarEvent[]): CalendarConflict[] {
  const conflicts: CalendarConflict[] = [];
  for (let i = 0; i < events.length; i += 1) {
    for (let j = i + 1; j < events.length; j += 1) {
      const a = events[i]!;
      const b = events[j]!;
      const overlapMinutes = overlaps(a, b);
      if (overlapMinutes <= 0) continue;
      const key = pairKey(a, b);
      const movePrimary =
        PRIORITY[key.primary.kind] > PRIORITY[key.overlap.kind];
      const recommended_to_move: CalendarConflict["recommended_to_move"] = movePrimary
        ? "overlap"
        : "primary";
      const reason = movePrimary
        ? `${key.primary.kind} keeps its slot — move "${key.overlap.title}".`
        : `${key.overlap.kind} keeps its slot — move "${key.primary.title}".`;
      conflicts.push({
        id: key.id,
        primary: key.primary,
        overlap: key.overlap,
        overlap_minutes: overlapMinutes,
        recommended_to_move,
        reason,
      });
    }
  }
  return conflicts.sort((x, y) => x.id.localeCompare(y.id));
}

/**
 * `suggestReschedule` — a convenience wrapper that returns the
 * event the AI believes should move for a given conflict id. If
 * the conflict isn't found, returns `null`.
 */
export function suggestReschedule(
  events: CalendarEvent[],
  conflictId: string,
): CalendarEvent | null {
  const conflicts = findConflicts(events);
  const conflict = conflicts.find((c) => c.id === conflictId);
  if (!conflict) return null;
  return conflict.recommended_to_move === "primary"
    ? conflict.primary
    : conflict.overlap;
}

export const __testables = {
  findConflicts,
  suggestReschedule,
  PRIORITY,
};
