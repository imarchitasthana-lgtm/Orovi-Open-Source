/**
 * Orovi — memory intelligence-layer types.
 *
 * The Memory Center is the cross-pillar aggregate home that
 * surfaces every fact the AI has learned about the user: imports
 * across journal/tasks/goals/calendar/knowledge/chat, user-created
 * memories, pending AI suggestions, pattern insights, personality
 * preferences, recommendation explanations ("why am I seeing this?"),
 * privacy mode presets, and a chronological timeline.
 *
 * Domain shapes re-export the upstream `AIMemory` /
 * `MemorySource` / `PrivacyPreferences` / `PrivacyMode` from
 * `lib/api/privacy.ts` so the dashboard wires up the moment the
 * hub endpoints land — the surface is contract-compatible today.
 *
 * Layers:
 *  - Memory card layer — `Memory`, category + source labels, importance tier.
 *  - Intelligence layer — `MemoryInsight`, `MemorySuggestion`,
 *    `RecommendationExplanation`, `MemorySearchHit`,
 *    `MemoryTimelineMoment`, `MemoryEmptyState`.
 *  - Personality layer — `Personality`, `CommunicationStyle`,
 *    `PlanningStyle`.
 *  - Privacy layer — `PrivacyMode` + preset label/body registry.
 *  - Home view — `MemoryHomeView` discriminated union for the dashboard.
 */

import type {
  AIMemory,
  MemorySource,
  PrivacyMode,
  PrivacyPreferences,
} from "@/lib/api/privacy";

// ---------------------------------------------------------------------------
// Re-exports — these are the upstream contract surfaces.
// ---------------------------------------------------------------------------

/** Memory is the canonical name in the dashboard; upstream is AIMemory. */
export type Memory = AIMemory;
export type { MemorySource, PrivacyPreferences, PrivacyMode };

// ---------------------------------------------------------------------------
// Memory taxonomy
// ---------------------------------------------------------------------------

export const MEMORY_CATEGORIES = [
  "goal",
  "project",
  "book",
  "preference",
  "routine",
  "context",
] as const;
export type MemoryCategory = (typeof MEMORY_CATEGORIES)[number];

export const MEMORY_CATEGORY_LABEL: Record<MemoryCategory, string> = {
  goal: "Goals",
  project: "Projects",
  book: "Learning",
  preference: "Personal Preferences",
  routine: "Work Style",
  context: "Important Events",
};

export const MEMORY_CATEGORY_DESCRIPTION: Record<MemoryCategory, string> = {
  goal: "Long-running ambitions the AI supports you on.",
  project: "Active work threads, deadlines, and dependencies.",
  book: "Books and learning threads you are exploring.",
  preference: "How Orovi should sound, look, and respond.",
  routine: "Daily rituals, energy patterns, and habits.",
  context: "Key events, transitions, and milestones.",
};

export const MEMORY_SOURCE_LABEL: Record<MemorySource, string> = {
  conversation: "Conversation",
  journal: "Journal",
  reading: "Reading",
  task: "Task",
  goal: "Goal",
  manual: "You wrote this",
  imported: "Imported",
};

// ---------------------------------------------------------------------------
// Importance tier
// ---------------------------------------------------------------------------

export const MEMORY_IMPORTANCE_HIGH = 0.8;
export const MEMORY_IMPORTANCE_MEDIUM = 0.5;

export type MemoryImportanceTier = "low" | "medium" | "high";

export function memoryImportanceTier(importance: number): MemoryImportanceTier {
  if (importance >= MEMORY_IMPORTANCE_HIGH) return "high";
  if (importance >= MEMORY_IMPORTANCE_MEDIUM) return "medium";
  return "low";
}

export const MEMORY_IMPORTANCE_TIER_LABEL: Record<MemoryImportanceTier, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

// ---------------------------------------------------------------------------
// Personality
// ---------------------------------------------------------------------------

export const COMMUNICATION_STYLES = [
  "concise",
  "detailed",
  "encouraging",
  "analytical",
  "creative",
] as const;
export type CommunicationStyle = (typeof COMMUNICATION_STYLES)[number];

export const COMMUNICATION_STYLE_LABEL: Record<CommunicationStyle, string> = {
  concise: "Concise",
  detailed: "Detailed",
  encouraging: "Encouraging",
  analytical: "Analytical",
  creative: "Creative",
};

export const COMMUNICATION_STYLE_DESCRIPTION: Record<CommunicationStyle, string> = {
  concise: "Shortest helpful answer. Numbers first.",
  detailed: "Full reasoning, citations, and tradeoffs.",
  encouraging: "Warm, supportive language. Acknowledge streaks and progress.",
  analytical: "Crisp tradeoff framing. Less flourish, more evidence.",
  creative: "Open with variations. Use metaphors and examples.",
};

export const PLANNING_STYLES = [
  "structured",
  "flexible",
  "minimal",
] as const;
export type PlanningStyle = (typeof PLANNING_STYLES)[number];

export const PLANNING_STYLE_LABEL: Record<PlanningStyle, string> = {
  structured: "Structured",
  flexible: "Flexible",
  minimal: "Minimal",
};

export const PLANNING_STYLE_DESCRIPTION: Record<PlanningStyle, string> = {
  structured: "Detailed plans with explicit ordering and deadlines.",
  flexible: "Loose ordering; adjust to energy and surprises.",
  minimal: "Only the one next step. No sequencing.",
};

export interface Personality {
  communication_style: CommunicationStyle;
  planning_style: PlanningStyle;
  /** ISO datetime of the last explicit user adjustment. */
  updated_at: string;
}

// ---------------------------------------------------------------------------
// Privacy mode presets
// ---------------------------------------------------------------------------

export const PRIVACY_MODE_LABEL: Record<PrivacyMode, string> = {
  standard: "Standard",
  private: "Private Session",
  memory_disabled: "Memory Disabled",
  offline: "Future Offline",
};

export const PRIVACY_MODE_BODY: Record<PrivacyMode, string> = {
  standard: "Orovi remembers what helps it help you, and shows you everything it remembers.",
  private: "Today's session does not save new memories. Existing memories stay read-only.",
  memory_disabled: "Orovi will not create or use AI memories until you re-enable them.",
  offline: "Orovi runs offline. Memories live only on this device until you reconnect.",
};

/**
 * Personality helper copy — kept in lockstep with the persona
 * editor so the dashboard / status surfaces don't drift.
 */
export const PERSONALITY_HELPER_TEXT =
  "Orovi is honoring your preferences. Change them in personality.";

// ---------------------------------------------------------------------------
// Suggestion queue
// ---------------------------------------------------------------------------

export type MemorySuggestionStatus = "pending" | "approved" | "rejected";

export interface MemorySuggestion {
  id: string;
  /** One-sentence fact the AI wants to remember. */
  proposed_fact: string;
  suggested_category: MemoryCategory;
  proposed_title: string;
  proposed_body: string;
  suggested_importance: number;
  suggested_source_kind: MemorySource;
  /** Short excerpt from the user's writing or chat that surfaced this pattern. */
  source_excerpt: string;
  /** IDs of memories whose presence supports this suggestion. */
  supporting_memory_ids: string[];
  created_at: string;
  status: MemorySuggestionStatus;
}

// ---------------------------------------------------------------------------
// Insights
// ---------------------------------------------------------------------------

export type MemoryInsightSeverity = "info" | "advisory";

export type MemoryInsightCategory =
  | "pattern_strength"
  | "memory_growth"
  | "recurring_preference"
  | "stale_memory"
  | "source_diversity";

export interface MemoryInsight {
  id: string;
  category: MemoryInsightCategory;
  severity: MemoryInsightSeverity;
  headline: string;
  body: string;
  related_memory_ids: string[];
  cta_href: string | null;
  cta_label: string | null;
}

export const MEMORY_INSIGHT_CATEGORY_LABEL: Record<MemoryInsightCategory, string> = {
  pattern_strength: "Pattern strengthened",
  memory_growth: "Memory growth",
  recurring_preference: "Recurring preference",
  stale_memory: "Stale memory",
  source_diversity: "Source diversity",
};

// ---------------------------------------------------------------------------
// Recommendation Explanation ("Why am I seeing this?")
// ---------------------------------------------------------------------------

export interface ExplanationBullet {
  text: string;
  source_memory_id: string | null;
  source_kind: MemorySource | null;
}

export type ExplanationConfidence = "low" | "medium" | "high";

export interface RecommendationExplanation {
  headline: string;
  bullets: ExplanationBullet[];
  confidence: ExplanationConfidence;
  /** ISO datetime when the user requested this explanation. */
  requested_at_iso: string;
}

export const RECOMMENDATION_EXPLANATION_CONFIDENCE_LABEL: Record<
  ExplanationConfidence,
  string
> = {
  low: "Tentative — based on a single memory.",
  medium: "Reasonable — based on a couple of consistent signals.",
  high: "Strong — repeated pattern across multiple sources.",
};

// ---------------------------------------------------------------------------
// Timeline + search
// ---------------------------------------------------------------------------

export interface MemoryTimelineMoment {
  date: string;        // YYYY-MM-DD
  iso: string;         // full ISO datetime
  title: string;
  body: string;
  category: MemoryCategory;
  source: MemorySource;
  importance: number;
  memory_id: string;
}

export interface MemorySearchHit {
  memory_id: string;
  score: number;        // 0–1
  matched_fields: ("title" | "description" | "tags" | "reason")[];
  /** Short snippet with the matched term preserved (verbatim, no markup). */
  snippet: string;
}

// ---------------------------------------------------------------------------
// Tags → Category inference (shared across derivers + components)
// ---------------------------------------------------------------------------

const TAG_TO_CATEGORY: ReadonlyArray<readonly [string[], MemoryCategory]> = [
  [["goal"], "goal"],
  [["project"], "project"],
  [["reading", "learning"], "book"],
  [["preference"], "preference"],
  [["routine", "habit"], "routine"],
];

/**
 * Single source of truth for tag → category inference.
 * Imported by `MemoryCard`, `MemoryTimelineSection`, and
 * `derive-memory-timeline.ts` so a tag taxonomy shift is a
 * one-file change. Priority order: goal > project > book >
 * preference > routine > context (the residual bucket).
 */
export function inferCategoryFromTags(tags: string[]): MemoryCategory {
  for (const [keys, category] of TAG_TO_CATEGORY) {
    if (keys.some((k) => tags.includes(k))) return category;
  }
  return "context";
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------

export type MemoryEmptyVariant =
  | "blank"
  | "just_meeting"
  | "ready_to_suggest"
  | "rich_bank";

export interface MemoryEmptyState {
  kind: MemoryEmptyVariant;
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

// ---------------------------------------------------------------------------
// Home view — discriminated union for the dashboard
// ---------------------------------------------------------------------------

export type MemoryHomeView =
  | { kind: "loading" }
  | {
      kind: "ready";
      memories: Memory[];
      suggestions: MemorySuggestion[];
      insights: MemoryInsight[];
      personality: Personality;
      privacy_mode: PrivacyMode;
    }
  | {
      kind: "empty";
      empty_state: MemoryEmptyState;
      personality: Personality;
      privacy_mode: PrivacyMode;
    }
  | { kind: "error"; message: string };
