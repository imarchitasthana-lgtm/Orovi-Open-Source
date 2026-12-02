/**
 * Orovi — knowledge intelligence-layer barrel.
 *
 * Single entry point so peer modules import from `@/lib/knowledge`
 * rather than reaching into individual derivation files.
 */

export type {
  Note,
  NoteSourceKind,
  Collection,
  CollectionKind,
  NoteConnection,
  NoteConnectionKind,
  KnowledgeInsight,
  KnowledgeInsightSeverity,
  KnowledgeInsightCategory,
  KnowledgeCluster,
  NoteSummary,
  KnowledgeHomeView,
  JournalEntry,
  KnowledgeEmptyState,
} from "./types";

export {
  NOTE_SOURCE_KINDS,
  NOTE_SOURCE_LABEL,
  COLLECTION_KINDS,
  COLLECTION_KIND_LABEL,
  NOTE_CONNECTION_LABEL,
} from "./types";

export {
  ALL_NOTES,
  KNOWLEDGE_FIXTURE_NOW,
  KNOWLEDGE_FIXTURE_DAY_MS,
  SAMPLE_NOTES,
  SAMPLE_COLLECTIONS,
  SAMPLE_CONNECTIONS,
  SAMPLE_CLUSTERS,
  SAMPLE_INSIGHTS,
  SAMPLE_NOTE_SUMMARY,
  fromNow,
} from "./fixtures";

export {
  deriveKnowledgeInsights,
  __testables as deriveKnowledgeInsightsInternals,
} from "./derive-knowledge-insights";

export {
  summarizeNote,
  __testables as summarizeNoteInternals,
} from "./summarize-note";

export {
  findConnections,
  __testables as findConnectionsInternals,
} from "./find-connections";

export {
  deriveKnowledgeEmptyState,
  __testables as deriveKnowledgeEmptyStateInternals,
} from "./derive-empty-state";
