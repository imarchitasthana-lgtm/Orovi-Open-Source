import type { JournalEntry } from "@/lib/api/journal";

/**
 * Orovi — knowledge intelligence-layer types.
 *
 * The knowledge surface treats information the way a thoughtful
 * second brain would: capture everything, organise gently, surface
 * connections, and never silently change the user's data. The
 * derivations in `lib/knowledge/*` produce immutable value-objects
 * that the dashboard + reader + graph + learning mode consume.
 *
 * Status / severity / category values are NEVER colour-alone — every
 * label ships colour + icon + text redundantly (carried over from
 * the journal pillar's design contract).
 */

/**
 * Note kinds — the way the user originally captured the idea.
 * Drives the source-icon glyph on note cards and the document
 * viewer's chrome (markdown vs. web clip vs. voice transcript, etc.).
 */
export const NOTE_SOURCE_KINDS = [
  "text",
  "markdown",
  "rich_text",
  "snippet",
  "code",
  "web_clip",
  "document",
  "image",
  "voice",
  "file",
] as const;
export type NoteSourceKind = (typeof NOTE_SOURCE_KINDS)[number];

export const NOTE_SOURCE_LABEL: Record<NoteSourceKind, string> = {
  text: "Quick note",
  markdown: "Markdown",
  rich_text: "Rich note",
  snippet: "Snippet",
  code: "Code",
  web_clip: "Web clip",
  document: "Document",
  image: "Image",
  voice: "Voice",
  file: "File",
};

/**
 * The canonical note. Dates are ISO strings on the wire; we never
 * carry Date objects across module boundaries. Tags are always
 * lower-cased before display; raw capture preserves user casing.
 */
export interface Note {
  id: string;
  owner_id: string;
  household_id: string;
  /** Short title — first 80 chars of the body if the user didn't title it. */
  title: string;
  /** Free-form body in the note's `format` language. */
  body: string;
  format: NoteSourceKind;
  /** Lower-cased tags. Orovi can auto-suggest via derive-empty-state
   * prompts; we never silently mutate this list. */
  tags: string[];
  /** Optional collection membership. A note belongs to ONE collection
   * for now; future versions allow many-to-many via `collection_ids`. */
  collection_id: string | null;
  created_at: string;
  updated_at: string;
  /** ISO datetime of when the note was last opened in the reader.
   * Used by the "Recently viewed" rail on the dashboard. */
  last_viewed_at: string | null;
  /** Cross-pillar links populated by future server enrichment; the
   * types exist today so dashboards can render them as soon as the
   * data is available. */
  related_note_ids: string[];
  related_goal_ids: string[];
  related_task_ids: string[];
  related_journal_ids: string[];
}

/**
 * The eight canonical collection kinds from the user spec. The
 * frontend accepts free text via `custom_kind_label` so users can
 * invent their own taxonomy without escaping the shape.
 */
export const COLLECTION_KINDS = [
  "school",
  "business",
  "programming",
  "books",
  "research",
  "ideas",
  "projects",
  "personal_growth",
] as const;
export type CollectionKind = (typeof COLLECTION_KINDS)[number];

export const COLLECTION_KIND_LABEL: Record<CollectionKind, string> = {
  school: "School",
  business: "Business",
  programming: "Programming",
  books: "Books",
  research: "Research",
  ideas: "Ideas",
  projects: "Projects",
  personal_growth: "Personal Growth",
};

export interface Collection {
  id: string;
  title: string;
  description: string | null;
  kind: CollectionKind;
  /** When `kind === "custom"`, surface this user-authored label. */
  custom_kind_label: string | null;
  /** Calm accent for the chip — limited to the design palette. */
  color: "primary" | "amber" | "violet" | "rose" | "teal";
  created_at: string;
  updated_at: string;
  /** Server-computed count; the dashboard also derives a live count
   * from the note stream so the client never needs to round-trip. */
  note_count: number;
  /** True for the system-seed collections Orovi creates on first run. */
  is_system: boolean;
}

/**
 * Connection between two notes — kind tells the reader *why* they
 * relate; `strength` 0–1 lets the graph view fade weak edges. The
 * `why_it_matters` line is what the AI writes in plain language;
 * the reader UI exposes it on hover.
 */
export type NoteConnectionKind =
  | "related"
  | "elaborates"
  | "references"
  | "extends"
  | "contradicts";

export const NOTE_CONNECTION_LABEL: Record<NoteConnectionKind, string> = {
  related: "Related",
  elaborates: "Elaborates",
  references: "References",
  extends: "Extends",
  contradicts: "Contradicts",
};

export interface NoteConnection {
  id: string;
  source_note_id: string;
  target_note_id: string;
  kind: NoteConnectionKind;
  /** 0–1 confidence the relationship is real. */
  strength: number;
  /** Plain-language rationale the AI gives the user. */
  why_it_matters: string;
}

/**
 * Coaching insights — the dashboard's "Orovi noticed" strip. Kept
 * short (severity + category + headline + body + optional CTA) so
 * they render identically on the dashboard, the reader footer, and
 * the cross-pillar coach surface.
 */
export type KnowledgeInsightSeverity = "info" | "advisory";
export type KnowledgeInsightCategory =
  | "orphan"
  | "weak_tag"
  | "stale"
  | "cross_collection"
  | "duplication"
  | "tag_dense"
  | "scope"
  | "growth";

export interface KnowledgeInsight {
  severity: KnowledgeInsightSeverity;
  category: KnowledgeInsightCategory;
  headline: string;
  body: string;
  cta?: string;
  ctaHref?: string;
}

/**
 * The summary the AI writes for any single note. `key_points` and
 * `questions` feed the Learning Mode deck; `action_items` flow
 * into the tasks dashboard when accepted.
 */
export interface NoteSummary {
  note_id: string;
  /** One-sentence TL;DR surfaced as the reader's pre-body teaser. */
  one_line: string;
  /** Short bullets the user can scan in <5 seconds. */
  key_points: string[];
  /** Actionable next steps the user might want to do. */
  action_items: string[];
  /** Questions the note raises — fuel for the learning deck. */
  questions: string[];
}

/**
 * Connection cluster — what `find-connections.ts` produces. A
 * cluster is a tiny topic graph: 2+ notes that the AI believes
 * belong together, with one of them nominated as the "anchor".
 */
export interface KnowledgeCluster {
  id: string;
  /** Note id — the cluster's anchor (usually oldest or most-referenced). */
  anchor_note_id: string;
  /** All note ids in the cluster, including the anchor. */
  note_ids: string[];
  /** Short cluster title the AI mints from dominant tags. */
  title: string;
  /** Plain-language explanation. */
  why_these_cluster: string;
  /** Strength 0–1. The graph uses this to color the cluster. */
  strength: number;
}

/**
 * `KnowledgeHomeView` — the discriminated union the dashboard
 * consumes to make empty / loading / ready / error branches
 * mutually exclusive at the type level.
 *
 * `KnowledgeHomeReady` carries the data the dashboard composites
 * need without forcing them to import the SAMPLE fixtures.
 */
export type KnowledgeHomeView =
  | { kind: "loading" }
  | {
      kind: "ready";
      notes: Note[];
      collections: Collection[];
      connections: NoteConnection[];
      clusters: KnowledgeCluster[];
    }
  | { kind: "empty" }
  | { kind: "error"; message: string };

/**
 * `KnowledgeEmptyState` — the discriminated union the
 * `<EmptyKnowledgeHome>` composite consumes. Every variant
 * ships an eyebrow + headline + body + a single CTA. The kind
 * drives the chooser for icon + colour so a designer can audit
 * the four options in one place.
 */
export interface KnowledgeEmptyState {
  kind: "blank" | "needs_homing" | "early" | "rhythm";
  eyebrow: string;
  headline: string;
  body: string;
  cta_label: string;
  cta_href: string;
}

/**
 * Lightweight re-export — consumers commonly do
 * `import type { JournalEntry } from "@/lib/knowledge"` so
 * cross-pillar links can be rendered without a second import path.
 */
export type { JournalEntry };
