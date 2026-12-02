import type {
  Collection,
  KnowledgeInsight,
  KnowledgeInsightCategory,
  KnowledgeInsightSeverity,
  Note,
} from "./types";

/**
 * Orovi — knowledge coaching insights.
 *
 * Companion deriver to the journal + goals coach strips. Same
 * shape (`{ severity, category, headline, body, cta?, ctaHref? }`)
 * so the eventual cross-pillar coach composite can consume all
 * three pillar insights without a fan-out rewrite.
 *
 * Rules are all deterministic; calibration anchors are documented
 * at the bottom of this file and matched by the unit tests.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SEVERITY_ORDER: Record<KnowledgeInsightSeverity, number> = {
  advisory: 0,
  info: 1,
};

const SIGNALS = {
  orphanMin: 1,
  weakTagMax: 1,
  staleDays: 60,
  tagDenseMin: 5,
  crossCollectionMinTags: 3,
  corpusScopeMin: 30,
  recentDaysWindow: 7,
} as const;

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

function isOrphan(note: Note): boolean {
  return note.tags.length === 0 && note.collection_id === null;
}

export function deriveKnowledgeInsights(
  notes: Note[],
  collections: Collection[],
  now: Date,
): KnowledgeInsight[] {
  const insights: KnowledgeInsight[] = [];

  // Orphan notes — never silent; always surfaced.
  const orphans = notes.filter(isOrphan);
  if (orphans.length >= SIGNALS.orphanMin) {
    insights.push({
      severity: "advisory",
      category: "orphan",
      headline: `${orphans.length} ${orphans.length === 1 ? "note has" : "notes have"} no tag or collection`,
      body: "Orphan notes drift — give them a home or they fade from memory.",
      cta: orphans.length === 1 ? "Find the orphan" : "Review orphans",
      ctaHref:
        orphans.length === 1
          ? `/knowledge/${orphans[0]!.id}`
          : "/knowledge",
    });
  }

  // Weak tags — notes with at most 1 tag.
  const weakTag = notes.filter(
    (n) => !isOrphan(n) && n.collection_id !== null && n.tags.length <= SIGNALS.weakTagMax,
  );
  if (weakTag.length >= 1) {
    insights.push({
      severity: "info",
      category: "weak_tag",
      headline: "Some notes need one more tag to feel findable",
      body: `${weakTag.length} ${weakTag.length === 1 ? "note has" : "notes have"} just one tag. A second tag cuts search time in half.`,
    });
  }

  // Stale notes — `updated_at` older than 60 days, no recent view.
  const stale = notes.filter((note) => {
    const sinceUpdate = daysAgo(now, note.updated_at);
    if (sinceUpdate === null) return false;
    if (sinceUpdate < SIGNALS.staleDays) return false;
    const sinceView = note.last_viewed_at
      ? daysAgo(now, note.last_viewed_at)
      : null;
    // Never-viewed → treat as stale; viewed-within-window → not stale.
    if (sinceView === null) return note.last_viewed_at === null;
    return sinceView >= SIGNALS.staleDays;
  });
  if (stale.length >= 1) {
    insights.push({
      severity: "info",
      category: "stale",
      headline: `${stale.length} ${stale.length === 1 ? "note hasn't been" : "notes haven't been"} touched in 60+ days`,
      body: "Re-reading old notes often unlocks the next idea. Pick one and spend 5 minutes.",
    });
  }

  // Cross-collection cohesion — a tag appears in ≥3 collections.
  const tagInCollections = new Map<string, Set<string>>();
  for (const note of notes) {
    if (!note.collection_id) continue;
    for (const tag of note.tags) {
      const key = tag.toLowerCase();
      const set = tagInCollections.get(key) ?? new Set<string>();
      set.add(note.collection_id);
      tagInCollections.set(key, set);
    }
  }
  const bridgeTags: string[] = [];
  for (const [tag, set] of tagInCollections) {
    if (set.size >= SIGNALS.crossCollectionMinTags) bridgeTags.push(tag);
  }
  if (bridgeTags.length >= 1) {
    insights.push({
      severity: "info",
      category: "cross_collection",
      headline: `"${bridgeTags[0]}" lives in ${tagInCollections.get(bridgeTags[0]!)?.size ?? 0} collections`,
      body: "A bridge topic — one concept showing up across domains is worth a dedicated growth check.",
    });
  }

  // Tag density — a single tag on ≥5 notes (info).
  const tagCounts = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.tags) {
      const key = tag.toLowerCase();
      tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
    }
  }
  let denseTag: { tag: string; count: number } | null = null;
  for (const [tag, count] of tagCounts) {
    if (count >= SIGNALS.tagDenseMin && (!denseTag || count > denseTag.count)) {
      denseTag = { tag, count };
    }
  }
  if (denseTag) {
    insights.push({
      severity: "info",
      category: "tag_dense",
      headline: `${denseTag.count} notes tagged "${denseTag.tag}"`,
      body: "A cluster is forming — capture a one-paragraph summary and pin it to the collection.",
    });
  }

  // Corpus scope — > 30 notes → monthly review.
  if (notes.length >= SIGNALS.corpusScopeMin) {
    insights.push({
      severity: "advisory",
      category: "scope",
      headline: "Your second brain has crossed 30 notes",
      body: "A monthly review keeps the corpus useful. Pick one collection each Sunday.",
      cta: "Open the dashboard",
      ctaHref: "/knowledge",
    });
  }

  // Growth — corpus grew this week (any note created in the last 7).
  const recentlyCreated = notes.filter((note) => {
    const days = daysAgo(now, note.created_at);
    return days !== null && days <= SIGNALS.recentDaysWindow;
  });
  if (recentlyCreated.length >= 3) {
    insights.push({
      severity: "info",
      category: "growth",
      headline: `${recentlyCreated.length} notes saved this week`,
      body: "Steady capture — your second brain is growing on rhythm.",
    });
  }

  // Sort: advisory → info preserving source order.
  return insights.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
}

export const __testables = {
  deriveKnowledgeInsights,
  SEVERITY_ORDER,
  SIGNALS,
};

export type { KnowledgeInsightCategory };
