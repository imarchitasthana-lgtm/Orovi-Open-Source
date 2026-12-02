/**
 * Orovi — search intelligence-layer barrel.
 *
 * Single import path for every type, fixture, and deriver the
 * universal command-center surface consumes. Peer modules import
 * from `@/lib/search`, never from individual files.
 */

export type {
  SearchableKind,
  CommandResult,
  CommandMatch,
  CommandRelated,
  SearchIntent,
  CommandMode,
  CommandAnswer,
  SearchState,
  QuickAction,
} from "./types";

export {
  SEARCHABLE_KINDS,
  SEARCHABLE_KIND_LABEL,
  SEARCH_HIT_CATEGORY_TO_KIND,
  KIND_TO_SEARCH_HIT_CATEGORY,
  SEARCH_INTENT_PREFIX_TOKEN,
  COMMAND_ANSWER_CONFIDENCE_LABEL,
  SEARCH_RANK_WEIGHTS,
  SEARCH_RANK_RECENCY_HALF_LIFE_DAYS,
  SEARCH_RANK_RECENCY_BOUNDS_LOW,
  SEARCH_RANK_MIN_SCORE,
  SEARCH_RANK_PERSIST_FLOOR,
} from "./types";

export {
  SEARCH_FIXTURE_NOW,
  SEARCH_FIXTURE_DAY_MS,
  fromNow,
  SAMPLE_INDEX,
  ALL_SEARCH_RESULTS,
  SAMPLE_COMMAND_RESULTS,
  ALL_COMMAND_RESULTS,
  SAMPLE_QUICK_ACTIONS,
  ALL_QUICK_ACTIONS,
  SAMPLE_INTENTS,
  SAMPLE_RECENT_QUERIES,
  SAMPLE_AI_ANSWERS,
  SAMPLE_TAG_FILTERS,
} from "./fixtures";

export { deriveCommandMode, __testables as deriveCommandModeInternals } from "./derive-command-mode";
export { deriveSearchRank, __testables as deriveSearchRankInternals } from "./derive-search-rank";
export { deriveSearchState, __testables as deriveSearchStateInternals } from "./derive-search-state";
export { derivePillarCoverage, __testables as derivePillarCoverageInternals } from "./derive-pillar-coverage";
