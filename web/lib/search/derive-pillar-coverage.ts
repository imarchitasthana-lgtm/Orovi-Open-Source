import type { CommandResult, SearchableKind } from "./types";

/**
 * Orovi — pillar coverage stat.
 *
 * Pure, deterministic. Aggregates how many hits fall into each
 * `SearchableKind`. The dashboard surfaces this as an insight
 * ("Search covers 7 of your pillars today") so the user knows
 * what the universal index can surface.
 */
export function derivePillarCoverage(results: CommandResult[]): Record<SearchableKind, number> {
  const counts: Record<SearchableKind, number> = {
    task: 0,
    goal: 0,
    project: 0,
    event: 0,
    journal: 0,
    reading: 0,
    note: 0,
    chat: 0,
    memory: 0,
    setting: 0,
    action: 0,
    route: 0,
  };
  for (const result of results) {
    counts[result.kind] = (counts[result.kind] ?? 0) + 1;
  }
  return counts;
}

export const __testables = {
  derivePillarCoverage,
};
