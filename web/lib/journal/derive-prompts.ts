import type { JournalEntry } from "@/lib/api/journal";
import type { ReflectionPrompt } from "./types";

/**
 * Orovi — reflection prompts.
 *
 * Generates the daily / weekly / monthly prompts the dashboard
 * surfaces and the writing surface shows in its empty state. The
 * logic intentionally avoids genre clichés; instead the prompt
 * depends on the user's recent activity so it feels bespoke.
 *
 * Calibration anchors (documented in the design source-of-truth):
 *
 *   - 7-day silence → low-friction prompt: "What's been on your
 *     mind?" (no prescription).
 *   - 3+ entries in 7 days → a deeper question is welcome.
 *   - Long entry (deep thinker) → a forward-look prompt.
 *   - Short entry streak (quick logger) → a "expand this"
 *     prompt that respects the brevity.
 *   - Nothing yet → "Just one sentence".
 *
 * Pure, deterministic. Tested directly.
 */

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function daysAgo(now: Date, iso: string | null | undefined): number | null {
  if (!iso) return null;
  const stamp = new Date(iso).getTime();
  if (Number.isNaN(stamp)) return null;
  return Math.floor((now.getTime() - stamp) / MS_PER_DAY);
}

function approxWords(content: string): number {
  return content.trim().split(/\s+/).filter(Boolean).length;
}

function isoFor(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Direction strings the writing surface can map to its placeholder. */
const PROMPTS_BY_INTENT = {
  silence: {
    cadence: "daily",
    headline: "What’s been on your mind?",
    body: "One sentence is enough. Don’t try to make it tidy.",
  },
  active: {
    cadence: "daily",
    headline: "What felt clear today?",
    body: "Pick one thing that moved forward — and one thing that didn’t.",
  },
  bigWin: {
    cadence: "daily",
    headline: "What did that win teach you?",
    body: "Write a sentence or two before the feeling fades.",
  },
  deep: {
    cadence: "daily",
    headline: "What deserves your attention next week?",
    body: "Forward-look prompt — pick the one thing you keep avoiding.",
  },
  expand: {
    cadence: "daily",
    headline: "Expand one sentence from today",
    body: "Pick a sentence that surprised you. Add one paragraph.",
  },
  emptyNever: {
    cadence: "daily",
    headline: "Just one sentence",
    body: "Anything true. A feeling, an observation, a small plan.",
  },
  weekly: {
    cadence: "weekly",
    headline: "What moved this week?",
    body: "Two wins, one friction, one intention for next week.",
  },
  monthly: {
    cadence: "monthly",
    headline: "How have you grown this month?",
    body: "Compare the month that just ended with the month before. What is different?",
  },
} as const satisfies Record<string, ReflectionPrompt>;

type PromptIntent = keyof typeof PROMPTS_BY_INTENT;

function ctaHrefFor(prompt: ReflectionPrompt, entryDate: Date): string | undefined {
  return `/journal/today?prompt=${encodeURIComponent(prompt.headline)}&date=${isoFor(entryDate)}`;
}

/**
 * Pick the single best prompt for *now*. Returns a `ReflectionPrompt`
 * whose cadence tells the dashboard where to show it.
 *
 * The result never fabricates a question; it always resolves to a
 * concrete intent that maps to a documented prompt.
 */
export function deriveReflectionPrompt(
  entries: JournalEntry[],
  now: Date,
): ReflectionPrompt {
  // No entries → the lowest-friction option.
  if (entries.length === 0) {
    return {
      ...PROMPTS_BY_INTENT.emptyNever,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.emptyNever, now),
    };
  }

  const sorted = entries
    .slice()
    .sort((a, b) =>
      new Date(b.entry_date).getTime() - new Date(a.entry_date).getTime(),
    );
  const mostRecent = sorted[0];
  const mostRecentDays = mostRecent ? daysAgo(now, mostRecent.entry_date) ?? Infinity : Infinity;

  // 7+ days of silence → low-friction prompt, week-cadence.
  if (mostRecentDays >= 7) {
    return {
      ...PROMPTS_BY_INTENT.silence,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.silence, now),
    };
  }

  // Active streak: 3+ entries in the last 7 days. Look at content
  // depth to choose between "active" and "bigWin".
  const last7Words = sorted
    .filter((entry) => {
      const days = daysAgo(now, entry.entry_date);
      return days !== null && days <= 7;
    })
    .map((entry) => approxWords(entry.content));
  const totalWords = last7Words.reduce((a, b) => a + b, 0);
  const avgWords = last7Words.length > 0 ? totalWords / last7Words.length : 0;

  if (avgWords >= 350) {
    return {
      ...PROMPTS_BY_INTENT.deep,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.deep, now),
    };
  }
  // Active but short — quick logger cadence: expand prompt.
  if (last7Words.length >= 4 && avgWords < 80) {
    return {
      ...PROMPTS_BY_INTENT.expand,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.expand, now),
    };
  }
  // Active and medium-depth: the "active" prompt respects it.
  if (last7Words.length >= 3) {
    return {
      ...PROMPTS_BY_INTENT.active,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.active, now),
    };
  }

  // 1-2 entries in the last week, otherwise recent enough — the
  // weekly / monthly cadence is best.
  if (mostRecentDays >= 1 && sorted.length >= 4) {
    return {
      ...PROMPTS_BY_INTENT.weekly,
      ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.weekly, now),
    };
  }

  // First-ever entry, or very sparse history → active prompt.
  return {
    ...PROMPTS_BY_INTENT.emptyNever,
    ctaHref: ctaHrefFor(PROMPTS_BY_INTENT.emptyNever, now),
  };
}

/** Test-only export. */
export const __testables = {
  deriveReflectionPrompt,
  PROMPTS_BY_INTENT,
  type: {} as { PromptIntent: PromptIntent },
};

// Resolves `PromptIntent` outside the module so downstream code
// can pass it around, but only as a type (not emitted at runtime).
export type { PromptIntent };
