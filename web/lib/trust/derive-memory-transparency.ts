/**
 * Orovi — Trust Center memory-transparency deriver.
 *
 * Pure. Composes the visible memory rows with retention dates,
 * the nearest `retention_until_iso`, the prune-count suggestion,
 * and the privacy visibility cap.
 */

import type { MemoryHomeView, TrustCenterInputs } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_RETENTION_DAYS = 365;

export function deriveMemoryTransparency(
  inputs: TrustCenterInputs,
  now: Date = new Date(),
): MemoryHomeView {
  const nowMs = now.getTime();
  const cap = inputs.preferences.memory_visibility_cap;
  const memories = inputs.memories;
  const total_count = memories.length;
  const visible_count = Math.min(memories.length, cap);
  // Prune count is memory entries > 90 days old AND status='open'
  // (default safety: keep edited ones, prune stale automatic ones).
  const prune_count = memories.filter((m) => {
    if (m.status !== "open") return false;
    const ts = Date.parse(m.created_at_iso);
    if (Number.isNaN(ts)) return false;
    return nowMs - ts > 90 * MS_PER_DAY;
  }).length;
  // Retention horizon: the earliest expiry across all entries;
  // null when no entry carries a date.
  const earliest = memories
    .map((m) => (m.retention_until_iso ? Date.parse(m.retention_until_iso) : null))
    .filter((n): n is number => n !== null && !Number.isNaN(n))
    .sort((a, b) => a - b)[0];
  const retention_until_iso = earliest
    ? new Date(earliest).toISOString()
    : null;
  // Default safety: when no retention date is set anywhere, anchor
  // to now + DEFAULT_RETENTION_DAYS.
  const defaultRetention = new Date(nowMs + DEFAULT_RETENTION_DAYS * MS_PER_DAY)
    .toISOString();
  return {
    memories: memories.slice(0, visible_count),
    total_count,
    visible_count,
    prune_count,
    retention_until_iso: retention_until_iso ?? defaultRetention,
  };
}

export const __testables = {
  deriveMemoryTransparency,
  DEFAULT_RETENTION_DAYS,
};
