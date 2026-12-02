import type { AIMemory } from "@/lib/api/privacy";

import type {
  Memory,
  MemorySuggestion,
  MemoryTimelineMoment,
  Personality,
  RecommendationExplanation,
} from "./types";

/**
 * Orovi — memory intelligence-layer fixtures.
 *
 * `MEMORY_FIXTURE_NOW` pins every relative date so derivations
 * are deterministic. The SAMPLE_MEMORIES array is hand-tuned to
 * span every category tier (goal / project / book / preference /
 * routine / context) and every source kind (conversation /
 * journal / reading / task / goal / manual) plus a stale memory
 * to anchor the timeline moment + search hit fixtures.
 *
 * Shape matches the upstream `AIMemory` from `lib/api/privacy.ts`
 * so swapping to a live hook is mechanical.
 */

export const MEMORY_FIXTURE_NOW = new Date("2026-08-04T12:00:00.000Z");
export const MEMORY_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

/** Build an ISO stamp `nDays` from `MEMORY_FIXTURE_NOW` (negative = past). */
export function fromNow(daysFromNow: number): string {
  return new Date(
    MEMORY_FIXTURE_NOW.getTime() + daysFromNow * MEMORY_FIXTURE_DAY_MS,
  ).toISOString();
}

/** Build an ISO stamp `nDays` from `MEMORY_FIXTURE_NOW` at a fixed UTC hour. */
export function fromNowAt(daysFromNow: number, hour: number, minute = 0): string {
  const stamp = new Date(
    MEMORY_FIXTURE_NOW.getTime() + daysFromNow * MEMORY_FIXTURE_DAY_MS,
  );
  stamp.setUTCHours(hour, minute, 0, 0);
  return stamp.toISOString();
}

// ---------------------------------------------------------------------------
// 10 SAMPLE_MEMORIES — every category × every source kind.
// ---------------------------------------------------------------------------

export const SAMPLE_MEMORIES: Memory[] = [
  {
    id: "550e8400-e29b-41d4-a716-446655440101",
    title: "Morning run, 6:30 AM",
    description: "User runs every morning at 6:30 AM; routine anchors their day.",
    source: "journal",
    created_at: fromNow(-20),
    last_used_at: fromNow(-1),
    importance: 0.85,
    reason: "Used to avoid scheduling conflicts before 9 AM.",
    tags: ["habit", "fitness", "routine"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440102",
    title: "Currently reading Deep Work",
    description: "Reading Cal Newport's Deep Work; approximately 42 of 296 pages.",
    source: "reading",
    created_at: fromNow(-15),
    last_used_at: fromNow(-3),
    importance: 0.72,
    reason: "Used to contextualize focus and productivity suggestions.",
    tags: ["reading", "focus"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440103",
    title: "Prefers 25/5 focus timing",
    description: "User prefers 25-minute focus blocks with 5-minute breaks.",
    source: "conversation",
    created_at: fromNow(-25),
    last_used_at: fromNow(-2),
    importance: 0.91,
    reason: "Used to personalize time-blocking recommendations.",
    tags: ["focus", "preference"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440104",
    title: "Orovi launch project",
    description: "User is shipping the Orovi app. Active work project with end-of-quarter pacing.",
    source: "task",
    created_at: fromNow(-60),
    last_used_at: fromNow(-4),
    importance: 0.78,
    reason: "Referenced when planning daily priorities and learning.",
    tags: ["work", "project", "deadline"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440105",
    title: "Goal: half marathon this fall",
    description: "User is training for a half marathon in October. Pacing is on schedule.",
    source: "goal",
    created_at: fromNow(-35),
    last_used_at: fromNow(-7),
    importance: 0.83,
    reason: "Used to prioritize fitness and scheduling suggestions.",
    tags: ["goal", "fitness", "deadline"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440106",
    title: "Prefers dark theme",
    description: "User always runs Orovi in dark mode for reduced eye strain.",
    source: "manual",
    created_at: fromNow(-75),
    last_used_at: fromNow(-1),
    importance: 0.95,
    reason: "Honored in every UI surface.",
    tags: ["preference", "appearance"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440107",
    title: "Lives in Berlin timezone (CET)",
    description: "User lives in Berlin. Calendar shows CET; quiet hours are 22:00–07:00.",
    source: "manual",
    created_at: fromNow(-90),
    last_used_at: fromNow(-10),
    importance: 0.6,
    reason: "Used to schedule focus blocks inside the working window.",
    tags: ["context", "timezone"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440108",
    title: "Studying machine learning foundations",
    description: "User is studying ML foundations: linear models, gradient descent, evaluation.",
    source: "reading",
    created_at: fromNow(-22),
    last_used_at: fromNow(-2),
    importance: 0.74,
    reason: "Used to surface study suggestions and connect notes.",
    tags: ["learning", "reading", "ml"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440109",
    title: "Major decision: chose product over research",
    description: "After 6 weeks of balancing, user chose the product track for the next year.",
    source: "journal",
    created_at: fromNow(-30),
    last_used_at: fromNow(-15),
    importance: 0.82,
    reason: "Anchors long-horizon career recommendations.",
    tags: ["decision", "career"],
    archived: false,
  },
  {
    id: "550e8400-e29b-41d4-a716-446655440110",
    title: "Prefers weekend planning reviews",
    description: "User likes to review upcoming week on Sunday evenings.",
    source: "conversation",
    created_at: fromNow(-65),
    last_used_at: fromNow(-9),
    importance: 0.68,
    reason: "Used to nudge weekly review prompts.",
    tags: ["preference", "review"],
    archived: false,
  },
];

export const ALL_MEMORIES: Memory[] = SAMPLE_MEMORIES;

// ---------------------------------------------------------------------------
// 4 SAMPLE_SUGGESTIONS — pending suggestions awaiting user approval.
// ---------------------------------------------------------------------------

export const SAMPLE_SUGGESTIONS: MemorySuggestion[] = [
  {
    id: "sug-001",
    proposed_fact: "User is exploring afternoon writing sessions.",
    suggested_category: "routine",
    proposed_title: "Afternoon writing experiment",
    proposed_body: "User mentioned trying a 30-minute afternoon writing session three times this week.",
    suggested_importance: 0.55,
    suggested_source_kind: "journal",
    source_excerpt: "Try a 30-minute writing block after lunch?",
    supporting_memory_ids: ["550e8400-e29b-41d4-a716-446655440101"],
    created_at: fromNow(-1),
    status: "pending",
  },
  {
    id: "sug-002",
    proposed_fact: "User leans toward analytical feedback from the AI.",
    suggested_category: "preference",
    proposed_title: "Prefers analytical feedback",
    proposed_body: "Three conversations this month explicitly asked for more data and less flourish.",
    suggested_importance: 0.7,
    suggested_source_kind: "conversation",
    source_excerpt: "Can you show me the tradeoff rather than cheer me on?",
    supporting_memory_ids: ["550e8400-e29b-41d4-a716-446655440103"],
    created_at: fromNow(-2),
    status: "pending",
  },
  {
    id: "sug-003",
    proposed_fact: "User has been re-prioritizing the launch weekly.",
    suggested_category: "context",
    proposed_title: "Weekly launch re-prioritization",
    proposed_body: "The Orovi launch project has been re-prioritized in the last 4 weekly reviews.",
    suggested_importance: 0.62,
    suggested_source_kind: "task",
    source_excerpt: "Move the launch milestone up; cut the polish tasks.",
    supporting_memory_ids: ["550e8400-e29b-41d4-a716-446655440104"],
    created_at: fromNow(-3),
    status: "pending",
  },
  {
    id: "sug-004",
    proposed_fact: "User wrote down a leg-day rhythm that could be a routine.",
    suggested_category: "routine",
    proposed_title: "Tuesday leg-day rhythm",
    proposed_body: "User logged three Tuesday leg days in a row.",
    suggested_importance: 0.5,
    suggested_source_kind: "journal",
    source_excerpt: "Squats, lunges, 30 min. Felt good.",
    supporting_memory_ids: ["550e8400-e29b-41d4-a716-446655440105"],
    created_at: fromNow(-4),
    status: "pending",
  },
];

export const ALL_SUGGESTIONS: MemorySuggestion[] = SAMPLE_SUGGESTIONS;

// ---------------------------------------------------------------------------
// One default Personality.
// ---------------------------------------------------------------------------

export const SAMPLE_PERSONALITIES: Personality[] = [
  {
    communication_style: "analytical",
    planning_style: "structured",
    updated_at: fromNow(-7),
  },
];

export const ALL_PERSONALITIES: Personality[] = SAMPLE_PERSONALITIES;

// ---------------------------------------------------------------------------
// 3 SAMPLE_RECOMMENDATION_EXPLANATIONS — "why am I seeing this?" examples.
// ---------------------------------------------------------------------------

export const SAMPLE_RECOMMENDATION_EXPLANATIONS: RecommendationExplanation[] = [
  {
    headline: "Why did Orovi recommend this morning focus block?",
    bullets: [
      {
        text: "Your goal 'half marathon this fall' ends in 9 weeks and you run every morning at 6:30 AM.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440105",
        source_kind: "goal",
      },
      {
        text: "You prefer 25-minute focus blocks with 5-minute breaks.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440103",
        source_kind: "conversation",
      },
      {
        text: "Your Orovi launch project is on the critical path this week.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440104",
        source_kind: "task",
      },
    ],
    confidence: "high",
    requested_at_iso: MEMORY_FIXTURE_NOW.toISOString(),
  },
  {
    headline: "Why is Orovi suggesting you write about this decision?",
    bullets: [
      {
        text: "You chose the product track a month ago. Writing captures the reasoning for future you.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440109",
        source_kind: "journal",
      },
      {
        text: "You prefer analytical feedback, so the prompt frames the tradeoffs.",
        source_memory_id: null,
        source_kind: null,
      },
    ],
    confidence: "medium",
    requested_at_iso: MEMORY_FIXTURE_NOW.toISOString(),
  },
  {
    headline: "Why is Orovi nudging your weekly review now?",
    bullets: [
      {
        text: "Sunday evening is the rhythm you said you like to plan with.",
        source_memory_id: "550e8400-e29b-41d4-a716-446655440110",
        source_kind: "conversation",
      },
      {
        text: "Today is Sunday.",
        source_memory_id: null,
        source_kind: null,
      },
    ],
    confidence: "medium",
    requested_at_iso: MEMORY_FIXTURE_NOW.toISOString(),
  },
];

export const ALL_RECOMMENDATION_EXPLANATIONS: RecommendationExplanation[] =
  SAMPLE_RECOMMENDATION_EXPLANATIONS;

// ---------------------------------------------------------------------------
// 5 SAMPLE_TIMELINE moments — chronological highlights.
// ---------------------------------------------------------------------------

export const SAMPLE_TIMELINE: MemoryTimelineMoment[] = SAMPLE_MEMORIES
  .slice(0, 5)
  .map((memory, index) => {
    const iso = memory.created_at;
    const date = iso.slice(0, 10);
    return {
      date,
      iso,
      title: memory.title,
      body: memory.description,
      category: inferCategoryFromTags(memory.tags),
      source: memory.source,
      importance: memory.importance,
      memory_id: memory.id,
    };
  });

function inferCategoryFromTags(tags: string[]): MemoryTimelineMoment["category"] {
  if (tags.includes("goal")) return "goal";
  if (tags.includes("project")) return "project";
  if (tags.includes("reading") || tags.includes("learning")) return "book";
  if (tags.includes("preference")) return "preference";
  if (tags.includes("routine") || tags.includes("habit")) return "routine";
  return "context";
}

export const ALL_TIMELINE_MOMENTS: MemoryTimelineMoment[] = SAMPLE_TIMELINE;

// ---------------------------------------------------------------------------
// 5 SAMPLE_SEARCH_HITS — search result demonstrations across fields.
// ---------------------------------------------------------------------------

export const SAMPLE_SEARCH_HITS = [
  {
    memory_id: "550e8400-e29b-41d4-a716-446655440101",
    score: 0.94,
    matched_fields: ["title", "tags"] as ("title" | "description" | "tags" | "reason")[],
    snippet: "Morning run, 6:30 AM — habit, fitness, routine",
  },
  {
    memory_id: "550e8400-e29b-41d4-a716-446655440103",
    score: 0.81,
    matched_fields: ["description", "tags"] as ("title" | "description" | "tags" | "reason")[],
    snippet: "25-minute focus blocks with 5-minute breaks — focus, preference",
  },
  {
    memory_id: "550e8400-e29b-41d4-a716-446655440105",
    score: 0.74,
    matched_fields: ["title", "description"] as ("title" | "description" | "tags" | "reason")[],
    snippet: "Half marathon this fall — training and pacing",
  },
  {
    memory_id: "550e8400-e29b-41d4-a716-446655440108",
    score: 0.62,
    matched_fields: ["title", "tags"] as ("title" | "description" | "tags" | "reason")[],
    snippet: "Studying machine learning foundations — learning, ml",
  },
  {
    memory_id: "550e8400-e29b-41d4-a716-446655440109",
    score: 0.5,
    matched_fields: ["description"] as ("title" | "description" | "tags" | "reason")[],
    snippet: "After 6 weeks of balancing — chose product track",
  },
];

export const ALL_SEARCH_HITS = SAMPLE_SEARCH_HITS;
