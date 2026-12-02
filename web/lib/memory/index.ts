/**
 * Orovi — memory intelligence-layer barrel.
 *
 * Single import path for every derivation, type, and fixture the
 * Memory Center surface consumes. Peer modules import from
 * `@/lib/memory`, never from individual files.
 */

export type {
  Memory,
  MemorySource,
  MemoryCategory,
  MemoryImportanceTier,
  CommunicationStyle,
  PlanningStyle,
  Personality,
  PrivacyMode,
  MemoryEmptyVariant,
  MemoryEmptyState,
  MemorySuggestion,
  MemorySuggestionStatus,
  MemoryInsight,
  MemoryInsightSeverity,
  MemoryInsightCategory,
  ExplanationBullet,
  ExplanationConfidence,
  RecommendationExplanation,
  MemoryTimelineMoment,
  MemorySearchHit,
  MemoryHomeView,
  PrivacyPreferences,
} from "./types";

export {
  MEMORY_CATEGORIES,
  MEMORY_CATEGORY_LABEL,
  MEMORY_CATEGORY_DESCRIPTION,
  MEMORY_SOURCE_LABEL,
  MEMORY_IMPORTANCE_HIGH,
  MEMORY_IMPORTANCE_MEDIUM,
  MEMORY_IMPORTANCE_TIER_LABEL,
  memoryImportanceTier,
  COMMUNICATION_STYLES,
  COMMUNICATION_STYLE_LABEL,
  COMMUNICATION_STYLE_DESCRIPTION,
  inferCategoryFromTags,
  PLANNING_STYLES,
  PLANNING_STYLE_LABEL,
  PLANNING_STYLE_DESCRIPTION,
  PRIVACY_MODE_LABEL,
  PRIVACY_MODE_BODY,
  PERSONALITY_HELPER_TEXT,
  RECOMMENDATION_EXPLANATION_CONFIDENCE_LABEL,
  MEMORY_INSIGHT_CATEGORY_LABEL,
} from "./types";

export {
  MEMORY_FIXTURE_NOW,
  MEMORY_FIXTURE_DAY_MS,
  fromNow,
  fromNowAt,
  SAMPLE_MEMORIES,
  ALL_MEMORIES,
  SAMPLE_SUGGESTIONS,
  ALL_SUGGESTIONS,
  SAMPLE_PERSONALITIES,
  ALL_PERSONALITIES,
  SAMPLE_RECOMMENDATION_EXPLANATIONS,
  ALL_RECOMMENDATION_EXPLANATIONS,
  SAMPLE_TIMELINE,
  ALL_TIMELINE_MOMENTS,
  SAMPLE_SEARCH_HITS,
  ALL_SEARCH_HITS,
} from "./fixtures";

export { deriveMemoryInsights, __testables as deriveMemoryInsightsInternals } from "./derive-memory-insights";
export { derivePendingSuggestions, __testables as derivePendingSuggestionsInternals } from "./derive-suggestions";
export { deriveRecommendationExplanation, __testables as deriveRecommendationExplanationInternals } from "./derive-recommendation-explanation";
export { deriveMemoryEmptyState, __testables as deriveMemoryEmptyStateInternals } from "./derive-empty-state";
export { deriveMemorySearch, __testables as deriveMemorySearchInternals } from "./derive-memory-search";
export { deriveMemoryTimeline, __testables as deriveMemoryTimelineInternals } from "./derive-memory-timeline";
