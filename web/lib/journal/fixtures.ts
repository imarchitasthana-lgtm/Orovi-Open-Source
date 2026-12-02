import type { JournalEntry } from "@/lib/api/journal";
import type {
  JournalMemory,
  JournalInsight,
  ReflectionPrompt,
  TimelineArc,
} from "./types";

/**
 * Orovi — journal intelligence-layer fixtures.
 *
 * Pinned `JOURNAL_FIXTURE_NOW` so derivations are deterministic
 * across machines. The fixtures cover two vital calibration
 * scenarios:
 *
 *   1. THRIVING_WEEK — 3 entries in the last 7 days (well-paced
 *      reflection, expect insights to celebrate the rhythm).
 *   2. SILENT_RECENTLY — zero entries in the last 7 days (a low-
 *      friction prompt should surface so the user comes back).
 *
 * Tests may import only `JOURNAL_FIXTURE_NOW` for the "now" arg;
 * ad-hoc `new Date()` calls in tests are a smell.
 */

export const JOURNAL_FIXTURE_NOW = new Date("2026-07-28T12:00:00.000Z");
export const JOURNAL_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

export function fromNow(days: number, hour = 12): string {
  const stamp = new Date(JOURNAL_FIXTURE_NOW.getTime() + days * JOURNAL_FIXTURE_DAY_MS);
  stamp.setUTCHours(hour, 0, 0, 0);
  return stamp.toISOString();
}

/** Build a minimal entry shape for the derivations. Content is a
 * short snippet because the derivations only scan the first 240
 * characters for keyword extraction. */
function entry(partial: Pick<JournalEntry, "id" | "entry_date" | "content"> & {
  tags?: string[] | null;
}): JournalEntry {
  return {
    id: partial.id,
    profile_id: "00000000-0000-4000-8000-000000000001",
    entry_date: partial.entry_date,
    content: partial.content,
    content_format: "markdown",
    revision_id: 1,
    tags: partial.tags ?? null,
    entry_metadata: null,
    extraction_status: "complete",
    extraction_run_at: partial.entry_date,
    created_at: partial.entry_date,
    updated_at: partial.entry_date,
  };
}

/**
 * Thriller / launch week — 3 entries in the last 7 days. Mid-post
 * cadence. The morning entry is short + tagged "focus", the
 * midday entry has a mood of "neutral", and the evening entry
 * celebrates a small win.
 */
export const THRIVING_WEEK: JournalEntry[] = [
  entry({
    id: "11111111-1111-4111-8111-111111111111",
    entry_date: fromNow(-2, 8),
    content: "Woke early. Reviewed the launch checklist before anyone else was awake. Felt ready.",
    tags: ["focus", "morning"],
  }),
  entry({
    id: "22222222-2222-4222-8222-222222222222",
    entry_date: fromNow(-3, 13),
    content: "Press kit draft came back from the designer. We iterate tomorrow. I feel neutral about it — ship-able.",
  }),
  entry({
    id: "33333333-3333-4333-8333-333333333333",
    entry_date: fromNow(-4, 21),
    content: "Read three chapters of the marketing book on the train. Highlighted one section twice. Small win for the week.",
    tags: ["Reading", "growth"],
  }),
  entry({
    id: "44444444-4444-4444-8444-444444444444",
    entry_date: fromNow(-15),
    content: "Set quarterly priorities on paper for the first time this year. It felt heavier than I expected.",
  }),
];

/**
 * Silent-recently scenario — entries stopped ~10 days ago. The
 * derivations should surface a low-friction prompt that invites
 * the user back without guilting them.
 */
export const SILENT_RECENTLY: JournalEntry[] = [
  entry({
    id: "55555555-5555-4555-8555-555555555555",
    entry_date: fromNow(-10),
    content: "Last journaling session this month. I noticed I keep dodging Tuesdays.",
    tags: ["observation"],
  }),
  entry({
    id: "66666666-6666-4666-8666-666666666666",
    entry_date: fromNow(-11),
    content: "Quiet day. Walked twice. Read a chapter and forgot it by dinner.",
  }),
];

/**
 * Dense thinker — one very long entry. Used to test the "Deep
 * Thinker / Quick Logger" mood-density hint in `derive-prompts.ts`.
 */
export const DEEP_THINKER_ENTRY: JournalEntry = entry({
  id: "77777777-7777-4777-8777-777777777777",
  entry_date: fromNow(-1, 19),
  content: Array(80).fill(
    "I keep coming back to why this matters. The work feels small tonight, but when I zoom out the run is longer than the day.",
  ).join(" "),
  tags: ["long", "reflection"],
});

/** All fixtures, in the order tests usually consume them. */
export const ALL_ENTRIES: JournalEntry[] = [
  ...THRIVING_WEEK,
  ...SILENT_RECENTLY,
  DEEP_THINKER_ENTRY,
];

/** Sample memories the dashboard + memory review can render. */
export const SAMPLE_MEMORIES: JournalMemory[] = [
  {
    id: "mem-1",
    category: "goal",
    title: "Quarterly priorities written on paper",
    body: "First time this year the user wrote priorities on paper. Source confidence high.",
    source_entry_id: "44444444-4444-4444-8444-444444444444",
    source_entry_date: fromNow(-15),
    verified_at: fromNow(-14),
    confidence: 0.92,
  },
  {
    id: "mem-2",
    category: "lesson",
    title: "Press-kit iterations need a fresh eye",
    body: "The user learned to schedule a designer review at least a day after drafting the press kit themselves.",
    source_entry_id: "22222222-2222-4222-8222-222222222222",
    source_entry_date: fromNow(-3),
    verified_at: fromNow(-2),
    confidence: 0.7,
  },
  {
    id: "mem-3",
    category: "moment",
    title: "Quiet double-walk day",
    body: "A day with two walks and a forgotten chapter. The user uses walking as a mood restoration.",
    source_entry_id: "66666666-6666-4666-8666-666666666666",
    source_entry_date: fromNow(-11),
    verified_at: fromNow(-10),
    confidence: 0.4,
  },
];

/** Sample insights the derivations should produce for THRIVING_WEEK. */
export const SAMPLE_INSIGHTS: JournalInsight[] = [
  {
    severity: "info",
    category: "rhythm",
    headline: "Strong reflection rhythm",
    body: "Three entries this week. You're building the habit on schedule.",
  },
  {
    severity: "info",
    category: "celebration",
    headline: "Reading paying off",
    body: "Two of your last three entries mention reading. The momentum is connecting.",
  },
];

/** Sample prompt the dashboard can surface today. */
export const SAMPLE_PROMPT: ReflectionPrompt = {
  cadence: "daily",
  headline: "What felt clear today?",
  body: "Pick one sentence and write it down. Specific beats eloquent every time.",
  ctaHref: "/journal/today?prompt=What+felt+clear+today%3F",
};

/** Sample timeline arcs. */
export const SAMPLE_TIMELINE_ARCS: TimelineArc[] = [
  {
    id: "arc-1",
    title: "Mid-July push",
    starts_on: fromNow(-15),
    ends_on: fromNow(-2),
    entry_count: 5,
    summary: "Five entries covering launch prep, reading, and a quiet walk day.",
    entry_ids: ALL_ENTRIES.map((e) => e.id).slice(0, 5),
  },
];
