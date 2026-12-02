import type { JournalEntry } from "@/lib/api/journal";

/**
 * Orovi — journal intelligence-layer types.
 *
 * The pure derivation functions live in `lib/journal/*` and produce
 * a small set of value-objects that the dashboard, the writing
 * surface, and the memory review consume. These types are the
 * contract between the derivations and the UI.
 *
 * The `JournalEntry` shape itself comes from `lib/api/journal.ts`
 * — we don't redefine it here. Only the *intelligence* types
 * derived from a stream of entries live here.
 */

/**
 * MemoryCategory — the kind of fact Orovi has "learned" about the
 * user from their journal. Drives both the memory review's filter
 * chips and the AI coaching cues.
 */
export const MEMORY_CATEGORIES = [
  "decision",
  "lesson",
  "achievement",
  "challenge",
  "goal",
  "idea",
  "project",
  "moment",
] as const;
export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export const MEMORY_CATEGORY_LABEL: Record<MemoryCategory, string> = {
  decision: "Decision",
  lesson: "Lesson",
  achievement: "Achievement",
  challenge: "Challenge",
  goal: "Goal",
  idea: "Idea",
  project: "Project",
  moment: "Moment",
};

/**
 * A `JournalMemory` is a long-lived fact Orovi believes is worth
 * remembering about the user. Memory extraction is a pure server
 * pipeline today; for the client-side derivation we re-create
 * the shape so the UI components are independent of the hub.
 */
export interface JournalMemory {
  id: string;
  category: MemoryCategory;
  /** Short headline rendered as the memory title. */
  title: string;
  /** One paragraph explaining the memory + the source entry. */
  body: string;
  /** Source entry — always present so the user can verify. */
  source_entry_id: string;
  source_entry_date: string;
  /** ISO datetime of when the memory was last verified. */
  verified_at: string;
  /** Confidence 0–1. The review surface uses this to sort. */
  confidence: number;
}

/**
 * Mood is a coarse 5-point scale. Stored at the entry level via
 * `entry_metadata.mood` and aggregated into a trend by
 * `derive-mood-trend.ts`.
 */
export const MOODS = [
  "very_low",
  "low",
  "neutral",
  "good",
  "great",
] as const;
export type Mood = (typeof MOODS)[number];

export const MOOD_LABEL: Record<Mood, string> = {
  very_low: "Very low",
  low: "Low",
  neutral: "Neutral",
  good: "Good",
  great: "Great",
};

export const MOOD_VALUE: Record<Mood, number> = {
  very_low: 1,
  low: 2,
  neutral: 3,
  good: 4,
  great: 5,
};

/**
 * `JournalInsight` — the AI coaching layer for the journal.
 * Drives the `<Coach>` strip on both the dashboard and the writing
 * surface footer. The shape mirrors `GoalInsight` so a future
 * cross-pillar coach component can consume both.
 */
export type JournalInsightSeverity = "info" | "advisory" | "urgent";
export type JournalInsightCategory =
  | "rhythm"
  | "mood"
  | "pattern"
  | "memory"
  | "celebration"
  | "scope";

export interface JournalInsight {
  severity: JournalInsightSeverity;
  category: JournalInsightCategory;
  headline: string;
  body: string;
  cta?: string;
  ctaHref?: string;
}

/**
 * `ReflectionPrompt` — what the AI suggests the user write about
 * next. The dashboard surfaces one prominently; the writing
 * surface can show one in the empty state.
 */
export type ReflectionPromptCadence = "daily" | "weekly" | "monthly";

export interface ReflectionPrompt {
  cadence: ReflectionPromptCadence;
  headline: string;
  body: string;
  /** Optional one-tap CTA → opens the writing surface with this
   * prompt pre-filled in a placeholder / first line. */
  ctaHref?: string;
}

/**
 * `TimelineArc` — a stretch of consecutive entries (separated by
 * gaps of more than 4 days) that form a coherent "chapter" of the
 * user's life. Rendered as labelled cards on the timeline view
 * with the entry list beneath.
 */
export interface TimelineArc {
  id: string;
  /** Short title derived from the dominant theme between entries. */
  title: string;
  /** ISO start date — first entry in the arc. */
  starts_on: string;
  /** ISO end date — last entry in the arc. */
  ends_on: string;
  /** Number of entries inside the arc. */
  entry_count: number;
  /** Short summary sentence derived from entry snippets. */
  summary: string;
  /** Entry ids inside the arc, ordered chronologically. */
  entry_ids: string[];
}

/**
 * `JournalHomeView` is the discriminated union the dashboard
 * consumes so empty / loading / ready / error branches are
 * mutually exclusive at the type level.
 */
export type JournalHomeView =
  | { kind: "loading" }
  | { kind: "ready"; entries: JournalEntry[]; memories: JournalMemory[] }
  | { kind: "empty" }
  | { kind: "error"; message: string };

/**
 * Lightweight re-export of the upstream entry type so consumers
 * commonly do `import type { JournalEntry } from "@/lib/journal"`.
 */
export type { JournalEntry };
