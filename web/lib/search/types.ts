/**
 * Orovi — universal command-center intelligence-layer types.
 *
 * The foundation palette (`web/components/ui/command-palette.tsx`)
 * owns the Cmd+K shell, the `cmdk` roving focus, the result preview
 * panel, and the upstream `SearchHit` / `SearchResponse` Zod
 * contract from `lib/api/search.ts`. The layer this file describes
 * sits ABOVE that surface and turns the palette into a universal
 * intelligence command center: the result cards are richer, the
 * intent is inferred from typed prefixes, AI summary mode is
 * explicit, every ranking decision is traceable, and the empty
 * state moves the user forward.
 *
 * Domain layers:
 *  - `SearchableKind` — closed-set taxonomy (12 kinds) with friendly
 *    labels and an `SEARCH_HIT_CATEGORY_TO_KIND` mapping that
 *    converts upstream `SearchHit.category` strings into enums.
 *  - `CommandResult` — extends upstream `SearchHit` with ranking,
 *    match diagnostic, related cross-pillar entities, and inline
 *    quick actions. The new fields are additive — the existing
 *    palette keeps working unchanged.
 *  - `SearchIntent` — discriminated union parsed from
 *    `derive-command-mode.ts` so the omnibar can switch modes
 *    instantly (search | action | ai-summarize).
 *  - `CommandAnswer` — the AI summary card shape when the user
 *    asks a natural-language question.
 *  - `SearchState` — discriminated union the palette owns. Replaces
 *    the ad-hoc tuple of (loading | data | query | error) with a
 *    single type every composite renders.
 *
 * Calibration anchors exposed as constants:
 *  - `SEARCH_RANK_WEIGHTS` — field-weighted scoring (mirror of
 *    `derive-memory-search.ts`).
 *  - `SEARCH_RANK_RECENCY_HALF_LIFE_DAYS` — recency decay in days.
 */

import type { SearchHit, QuickAction } from "@/lib/api/search";

export type { QuickAction } from "@/lib/api/search";

// ---------------------------------------------------------------------------
// SearchableKind
// ---------------------------------------------------------------------------

export const SEARCHABLE_KINDS = [
  "task",
  "goal",
  "project",
  "event",
  "journal",
  "reading",
  "note",
  "chat",
  "memory",
  "setting",
  "action",
  "route",
] as const;
export type SearchableKind = (typeof SEARCHABLE_KINDS)[number];

export const SEARCHABLE_KIND_LABEL: Record<SearchableKind, string> = {
  task: "Tasks",
  goal: "Goals",
  project: "Projects",
  event: "Events",
  journal: "Journal",
  reading: "Reading",
  note: "Notes",
  chat: "AI Chats",
  memory: "Memories",
  setting: "Settings",
  action: "Commands",
  route: "Routes",
};

/**
 * Maps the loose `SearchHit.category` strings from `lib/api/search.ts`
 * to the closed-set `SearchableKind` taxonomy. Unknown categories
 * fall back to "route" so the palette never throws on a new
 * upstream category string.
 */
export const SEARCH_HIT_CATEGORY_TO_KIND: Record<string, SearchableKind> = {
  Tasks: "task",
  Goals: "goal",
  Projects: "project",
  Events: "event",
  Journal: "journal",
  Reading: "reading",
  Notes: "note",
  "AI Chats": "chat",
  Memories: "memory",
  Settings: "setting",
  Statistics: "route",
  Insights: "route",
  People: "route",
};

/**
 * Inverse mapping — given a `SearchableKind`, what upstream category
 * string should we use when synthesizing a new `SearchHit`? Falls
 * back to the kind's label for kinds that don't have a perfect upstream
 * counterpart (e.g. `event` → "Events").
 */
export const KIND_TO_SEARCH_HIT_CATEGORY: Record<SearchableKind, string> = {
  task: "Tasks",
  goal: "Goals",
  project: "Projects",
  event: "Events",
  journal: "Journal",
  reading: "Reading",
  note: "Notes",
  chat: "AI Chats",
  memory: "Memories",
  setting: "Settings",
  action: "Commands",
  route: "Insights",
};

// ---------------------------------------------------------------------------
// CommandResult (extends upstream SearchHit)
// ---------------------------------------------------------------------------

export interface CommandMatch {
  field: "title" | "subtitle" | "preview" | "category" | "breadcrumbs";
  term: string;
  /**
   * Anchor-weighted contribution from this single field. Typical
   * range 0..2 (exact-match anchor = 2.0, prefix = 1.4, includes = 1.0).
   * The overall `CommandResult.score` is independently clamped to
   * 0..1 by `deriveSearchRank`.
   */
  score_contribution: number;
}

export interface CommandRelated {
  kind: SearchableKind;
  id: string;
  title: string;
  href: string;
}

/**
 * Additive extension of the upstream `SearchHit`. The new fields
 * describe the intelligence layer's interpretation: which kind,
 * how well it matched, when it was last consulted, related
 * cross-pillar entities, and inline quick actions.
 */
export type CommandResult = SearchHit & {
  kind: SearchableKind;
  /** Score 0..1, derived by `derive-search-rank`. */
  score: number;
  /** `null` when the upstream hit has no `lastUpdated` ISO. */
  last_used_at: Date | null;
  related_to?: CommandRelated[];
  quick_actions?: QuickAction[];
  match?: CommandMatch;
};

// ---------------------------------------------------------------------------
// SearchIntent
// ---------------------------------------------------------------------------

export type SearchIntent =
  | {
      kind: "search";
      raw: string;
      query: string;
      tag_filters: string[];
      kind_filters: SearchableKind[];
    }
  | {
      kind: "action";
      verb: string;
    }
  | {
      kind: "ai-summarize";
      question: string;
    };

export type CommandMode = SearchIntent["kind"];

/**
 * Trigger tokens the parser recognizes. The literal character at
 * the start of the query decides the mode:
 *   `>` — action (Create task, Open dashboard, etc.) → search_intent.kind = "action"
 *   `?` — natural-language question → search_intent.kind = "ai-summarize"
 *   `@` — entity scope (people / projects)
 *   `#` — tag scope
 *   `/` — section scope (routes)
 *   anything else — search by content
 */
export const SEARCH_INTENT_PREFIX_TOKEN: Record<CommandMode, string> = {
  search: "",
  action: ">",
  "ai-summarize": "?",
};

// ---------------------------------------------------------------------------
// CommandAnswer (AI summary card)
// ---------------------------------------------------------------------------

export interface CommandAnswer {
  mode: "ai-summarize";
  query: string;
  headline: string;
  themes: string[];
  bullets: string[];
  sources: CommandResult[];
  confidence: "low" | "medium" | "high";
  generated_at: Date;
}

export const COMMAND_ANSWER_CONFIDENCE_LABEL: Record<CommandAnswer["confidence"], string> = {
  low: "Tentative — based on a few short notes.",
  medium: "Reasonable — based on a couple of consistent signals.",
  high: "Strong — repeated pattern across multiple sources.",
};

// ---------------------------------------------------------------------------
// SearchState — discriminated union the palette consumes
// ---------------------------------------------------------------------------

export type SearchState =
  | {
      kind: "idle";
      recent_queries: string[];
      pinned: CommandResult[];
      quick_actions: QuickAction[];
    }
  | { kind: "searching"; query: string }
  | {
      kind: "results";
      query: string;
      intent: SearchIntent;
      results: CommandResult[];
      total: number;
    }
  | { kind: "ai_summarizing"; query: string }
  | { kind: "ai_answer"; answer: CommandAnswer }
  | {
      kind: "no_results";
      query: string;
      intent: SearchIntent;
      create_actions: QuickAction[];
    }
  | { kind: "error"; query: string; message: string };

// ---------------------------------------------------------------------------
// Ranking constants
// ---------------------------------------------------------------------------

export const SEARCH_RANK_WEIGHTS = {
  title: 0.45,
  subtitle: 0.25,
  preview: 0.15,
  category: 0.05,
  breadcrumbs: 0.1,
} as const;

export const SEARCH_RANK_RECENCY_HALF_LIFE_DAYS = 14;
export const SEARCH_RANK_RECENCY_BOUNDS_LOW = 0.5;
export const SEARCH_RANK_MIN_SCORE = 0.04;

/**
 * Minimum rank score for a result to be persisted. Anything under
 * this sticks the result in the bucket of "weak matches we don't
 * surface to avoid noise."
 */
export const SEARCH_RANK_PERSIST_FLOOR = 0.05;
