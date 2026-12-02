import type { Memory, MemoryInsight, MemoryInsightCategory } from "./types";
import { MEMORY_IMPORTANCE_HIGH } from "./types";

/**
 * Orovi — memory insights.
 *
 * Pure, deterministic. Inspects the active memory bank and emits
 * at most one insight per category. The dashboard renders the
 * insight strip ABOVE the memory list so the user lands on a
 * small number of forward-moving observations, not a 50-row table.
 *
 * Calibration anchors (matched by tests):
 *   pattern_strength       — ≥1 high-importance memory with ≥2 supporting memories (informational).
 *   memory_growth          — active count ≥ 6 (informational).
 *   recurring_preference   — ≥2 preference memories (informational).
 *   stale_memory           — ≥1 memory with last_used_at older than 60 days (advisory).
 *   source_diversity       — ≥4 distinct sources represented (informational).
 *   NEVER colour-alone — insights always include headline + body + (optional) cta.
 */

const STALE_THRESHOLD_DAYS = 60;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function deriveMemoryInsights(
  memories: Memory[],
  now: Date,
): MemoryInsight[] {
  const active = memories.filter((m) => !m.archived);
  const by_category: Partial<Record<MemoryInsightCategory, MemoryInsight>> = {};

  // pattern_strength — top-importance memory has multiple peers.
  const top = [...active].sort((a, b) => b.importance - a.importance)[0];
  if (top) {
    const peers = active.filter((m) => m.id !== top.id).length;
    if (top.importance >= MEMORY_IMPORTANCE_HIGH && peers >= 2) {
      by_category.pattern_strength = {
        id: `insight-pattern-${top.id}`,
        category: "pattern_strength",
        severity: "info",
        headline: `A pattern is shaping around "${truncate(top.title, 50)}".`,
        body: `${peers + 1} memories now point to this direction; Orovi will lean on it for future suggestions.`,
        related_memory_ids: [top.id],
        cta_href: "/memory/search",
        cta_label: "See supporting memories",
      };
    }
  }

  // memory_growth
  if (active.length >= 6) {
    by_category.memory_growth = {
      id: "insight-memory-growth",
      category: "memory_growth",
      severity: "info",
      headline: `${active.length} memories are shaping how Orovi thinks.`,
      body: "Each one tightens upcoming suggestions and explains them better.",
      related_memory_ids: [],
      cta_href: "/memory",
      cta_label: "Browse the bank",
    };
  }

  // recurring_preference
  const preferences = active.filter((m) => m.source === "manual" || m.tags.includes("preference"));
  if (preferences.length >= 2) {
    by_category.recurring_preference = {
      id: "insight-recurring-preference",
      category: "recurring_preference",
      severity: "info",
      headline: `A preference has been reinforced ${preferences.length} times.`,
      body: "Same direction across multiple memories; Orovi will keep honoring it.",
      related_memory_ids: preferences.map((m) => m.id),
      cta_href: "/memory/personality",
      cta_label: "Tune personality",
    };
  }

  // stale_memory
  const cutoffMs = now.getTime() - STALE_THRESHOLD_DAYS * MS_PER_DAY;
  const stale = active.filter((m) => {
    if (!m.last_used_at) return true;
    const t = new Date(m.last_used_at).getTime();
    return !Number.isNaN(t) && t < cutoffMs;
  });
  if (stale.length > 0) {
    const first = stale[0]!;
    by_category.stale_memory = {
      id: `insight-stale-${first.id}`,
      category: "stale_memory",
      severity: "advisory",
      headline: `${stale.length} memory hasn't been used in a while.`,
      body: `Last referenced: "${truncate(first.title, 50)}". Edit or archive it if the world has moved on.`,
      related_memory_ids: stale.slice(0, 3).map((m) => m.id),
      cta_href: "/memory/controls",
      cta_label: "Open memory controls",
    };
  }

  // source_diversity
  const sources = new Set(active.map((m) => m.source));
  if (sources.size >= 4) {
    by_category.source_diversity = {
      id: "insight-source-diversity",
      category: "source_diversity",
      severity: "info",
      headline: `Orovi is listening across ${sources.size} sources.`,
      body: "Conversations, journal, and goals are all feeding the bank. Less blind spots.",
      related_memory_ids: [],
      cta_href: "/memory",
      cta_label: "See source mix",
    };
  }

  // Order: advisory → info; deterministic tiebreak by category id.
  return Object.values(by_category).sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === "advisory" ? -1 : 1;
    return a.id.localeCompare(b.id);
  });
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

export const __testables = {
  deriveMemoryInsights,
  STALE_THRESHOLD_DAYS,
};
