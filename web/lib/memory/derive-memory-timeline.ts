import type { Memory, MemoryTimelineMoment } from "./types";
import { inferCategoryFromTags } from "./types";

/**
 * Orovi — memory timeline.
 *
 * Pure, deterministic. Returns the chronologically-sorted last
 * `horizonDays` days of memory moments. The dashboard renders the
 * top N most-recent memories as a vertical timeline with significance
 * dots. Each moment carries the memory_id so the surface can drill
 * back into the bank.
 *
 * Calibration anchors (matched by tests):
 *   horizon_days default = 30
 *   cap per category not bounded — the surface shows them all.
 *   order: created_at desc (newest first).
 *   drop archived.
 *   infer category from tags (single source of truth in `types.ts`):
 *     goal > project > book (reading|learning) > preference > routine > context.
 */

const DEFAULT_HORIZON_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function deriveMemoryTimeline(
  memories: Memory[],
  now: Date,
  horizonDays: number = DEFAULT_HORIZON_DAYS,
): MemoryTimelineMoment[] {
  const cutoffMs = now.getTime() - horizonDays * MS_PER_DAY;
  return memories
    .filter((m) => !m.archived)
    .filter((m) => {
      const t = new Date(m.created_at).getTime();
      return !Number.isNaN(t) && t >= cutoffMs;
    })
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .map((m) => buildMoment(m));
}

export function buildMoment(memory: Memory): MemoryTimelineMoment {
  return {
    date: memory.created_at.slice(0, 10),
    iso: memory.created_at,
    title: memory.title,
    body: memory.description,
    category: inferCategoryFromTags(memory.tags),
    source: memory.source,
    importance: memory.importance,
    memory_id: memory.id,
  };
}

export const __testables = {
  deriveMemoryTimeline,
  DEFAULT_HORIZON_DAYS,
};
