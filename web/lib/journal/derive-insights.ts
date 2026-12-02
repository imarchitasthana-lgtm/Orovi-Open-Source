import type { JournalEntry } from "@/lib/api/journal";
import type {
  JournalInsight,
  JournalInsightCategory,
  JournalInsightSeverity,
  JournalMemory,
} from "./types";
import { MOOD_LABEL } from "./types";

/**
 * Orovi — journal coaching insights.
 *
 * Mirrors `lib/goals/derive-insights.ts` so the coach surface is
 * pattern-consistent across pillars. Each insight carries:
 *
 *   - severity, category
 *   - headline, body
 *   - optional cta + ctaHref
 *
 * Insertion order: most impactful first; ties fall back to the
 * deterministic ID-based sort. Pure, deterministic.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const SEVERITY_ORDER: Record<JournalInsightSeverity, number> = {
  urgent: 0,
  advisory: 1,
  info: 2,
};

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso);
  if (Number.isNaN(stamp.getTime())) return null;
  return Math.floor((now.getTime() - stamp.getTime()) / MS_PER_DAY);
}

/**
 * Approximate word count from a free-form entry's content body.
 * Whitespace split, empty strings dropped. Used to detect "deep
 * thinkers" vs "quick loggers" in `derive-prompts.ts`.
 */
function approxWords(content: string): number {
  return content.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Build the ordered coaching-cue list for the journal. If memories
 * are supplied the derivation folds them in as celebration cues
 * when they relate to recent entries.
 */
export function deriveInsights(
  entries: JournalEntry[],
  now: Date,
  memories: JournalMemory[] = [],
): JournalInsight[] {
  const open = entries
    .slice()
    .sort((a, b) =>
      new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime(),
    );

  const insights: JournalInsight[] = [];

  // Rhythm signal: count entries in the last 7 days.
  const last7Days = open.filter((entry) => {
    const days = daysAgo(now, entry.entry_date);
    return days !== null && days <= 7;
  });
  // Drop duplicates by date so several "morning check-ins" don't
  // inflate the count.
  const distinct7 = new Set(last7Days.map((e) => e.entry_date));
  if (distinct7.size >= 3) {
    insights.push({
      severity: "info",
      category: "rhythm",
      headline: "Strong reflection rhythm",
      body: `${distinct7.size} entries this week. You're building the habit on schedule.`,
    });
  } else if (distinct7.size === 0) {
    const mostRecent = open[0];
    if (mostRecent) {
      const daysSince = daysAgo(now, mostRecent.entry_date) ?? Infinity;
      if (daysSince >= 7) {
        insights.push({
          severity: "advisory",
          category: "rhythm",
          headline: "Quiet for a while",
          body: `${daysSince} days since the last entry. Even one sentence today rebuilds the streak.`,
          cta: "Write one sentence",
          ctaHref: "/journal/today",
        });
      }
    }
  } else if (distinct7.size === 1) {
    insights.push({
      severity: "info",
      category: "rhythm",
      headline: "A single reflection this week",
      body: "A second entry — even a short one — is the easiest way to keep the rhythm.",
      cta: "Add another reflection",
      ctaHref: "/journal/today",
    });
  }

  // Memory-related celebration cue: any memory verified in the
  // last 7 days gets acknowledged.
  const freshMemories = memories
    .filter((mem) => {
      const days = daysAgo(now, mem.verified_at);
      return days !== null && days <= 7;
    })
    .slice(0, 2);
  for (const mem of freshMemories) {
    insights.push({
      severity: "info",
      category: "memory",
      headline: "Orovi noticed: " + mem.title,
      body: mem.body,
      cta: "Review memory",
      ctaHref: "/journal/memory",
    });
  }

  // Pattern detection: scan the last 14 days for repeated tags.
  const last14 = open.filter((entry) => {
    const days = daysAgo(now, entry.entry_date);
    return days !== null && days <= 14;
  });
  const tagCounts = new Map<string, number>();
  for (const entry of last14) {
    for (const tag of entry.tags ?? []) {
      const key = tag.toLowerCase();
      tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
    }
  }
  let topTag: { tag: string; count: number } | null = null;
  for (const [tag, count] of tagCounts) {
    if (count >= 3 && (!topTag || count > topTag.count)) {
      topTag = { tag, count };
    }
  }
  if (topTag) {
    insights.push({
      severity: "info",
      category: "pattern",
      headline: `${topTag.tag} keeps coming up`,
      body: `${topTag.count} of your last two weeks mention “${topTag.tag}”. Worth a closer look.`,
    });
  }

  // Mood recap cue when entry_metadata.mood string is present.
  const recentMood = last7Days.find((entry) => entry.entry_metadata?.mood);
  if (recentMood && recentMood.entry_metadata?.mood) {
    const raw = String(recentMood.entry_metadata.mood).toLowerCase();
    const moodKey = (["very_low", "low", "neutral", "good", "great"] as const)
      .find((key) => MOOD_LABEL[key] === raw || key === raw);
    if (moodKey) {
      insights.push({
        severity: "info",
        category: "mood",
        headline: `Mood trend this week: ${MOOD_LABEL[moodKey]}`,
        body: "A short sentence about why would help future you look back.",
      });
    }
  }

  // Scope cue: long archives become hard to navigate. Suggest
  // monthly reviews when the corpus exceeds 30 entries.
  if (open.length >= 30) {
    insights.push({
      severity: "advisory",
      category: "scope",
      headline: "Time for a checkpoint",
      body: `${open.length} entries saved. Consider a monthly review to surface the through-line.`,
      cta: "Plan a review",
      ctaHref: "/journal/timeline",
    });
  }

  // Sort: urgent → advisory → info, preserving original order
  // within band so the most specific signal stays on top.
  return insights.sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );
}

/** Exposed for tests + the dashboard reasoning. */
export const __testables = { deriveInsights, SEVERITY_ORDER };

/** Re-export the category union so consumers don't need a separate
 * import path. */
export type { JournalInsightCategory };
