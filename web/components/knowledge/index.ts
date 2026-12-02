/**
 * Orovi — knowledge components barrel.
 *
 * Single import path for every composite the knowledge pillar
 * surfaces. Doc + tests import from here, never from individual
 * files.
 */

export { NoteCard, type NoteCardProps } from "./note-card";
export { CollectionCard, type CollectionCardProps } from "./collection-card";
export {
  KnowledgeInsightsStrip,
  type KnowledgeInsightsStripProps,
} from "./insights-strip";
