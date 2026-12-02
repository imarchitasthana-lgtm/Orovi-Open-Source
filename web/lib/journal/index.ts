/**
 * Orovi — journal intelligence-layer barrel.
 *
 * One entry point so peer modules import from `@/lib/journal`
 * rather than reaching into individual derivation files. The
 * list documents the public surface.
 */

export type {
  JournalMemory,
  MemoryCategory,
  JournalInsight,
  JournalInsightCategory,
  JournalInsightSeverity,
  Mood,
  ReflectionPrompt,
  ReflectionPromptCadence,
  TimelineArc,
  JournalHomeView,
  JournalEntry,
} from "./types";

export {
  MEMORY_CATEGORIES,
  MEMORY_CATEGORY_LABEL,
  MOODS,
  MOOD_LABEL,
  MOOD_VALUE,
} from "./types";

export {
  ALL_ENTRIES,
  DEEP_THINKER_ENTRY,
  JOURNAL_FIXTURE_DAY_MS,
  JOURNAL_FIXTURE_NOW,
  SAMPLE_INSIGHTS,
  SAMPLE_MEMORIES,
  SAMPLE_PROMPT,
  SAMPLE_TIMELINE_ARCS,
  SILENT_RECENTLY,
  THRIVING_WEEK,
  fromNow,
} from "./fixtures";

export {
  deriveInsights,
  __testables as deriveInsightsInternals,
} from "./derive-insights";

export {
  deriveReflectionPrompt,
  __testables as derivePromptsInternals,
} from "./derive-prompts";

export {
  deriveTimeline,
  deriveTimelineMemoized,
  __testables as deriveTimelineInternals,
} from "./derive-timeline";
