import type {
  Collection,
  KnowledgeCluster,
  KnowledgeInsight,
  Note,
  NoteConnection,
  NoteSummary,
} from "./types";

/**
 * Orovi — knowledge intelligence-layer fixtures.
 *
 * The `KNOWLEDGE_FIXTURE_NOW` value pins every relative date so
 * derivations are fully deterministic across runs. UI composites
 * read these when the API endpoints aren't wired yet; once the
 * server ships the hook is swapped without touching the surfaces.
 */

/** 2026-08-01 noon UTC — a Saturday, the day Orovi's seed runs. */
export const KNOWLEDGE_FIXTURE_NOW = new Date("2026-08-01T12:00:00.000Z");

/** Convenience helper — milliseconds per day, matches the journal pillar. */
export const KNOWLEDGE_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Build an ISO stamp `nDays` from `KNOWLEDGE_FIXTURE_NOW` (negative
 * is "in the past"). Used by every fixture entry so the dashboard
 * derives the same dates no matter when the test runs.
 */
export function fromNow(daysFromNow: number): string {
  return new Date(
    KNOWLEDGE_FIXTURE_NOW.getTime() + daysFromNow * KNOWLEDGE_FIXTURE_DAY_MS,
  ).toISOString();
}

/* -------------------------------------------------------------------- */
/* Notes                                                                */
/* -------------------------------------------------------------------- */

/** "Programming" collection — three connected notes on one theme. */
const NOTE_PROGRAMMING_1: Note = {
  id: "note-prog-001",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Why TypeScript caught on",
  body:
    "TypeScript succeeded not because of types, but because it lowered the cost " +
    "of refactoring. The optional-any escape hatch makes adoption incremental — a " +
    "rare product decision. Most typing systems force a big-bang rewrite.",
  format: "markdown",
  tags: ["typescript", "history", "engineering"],
  collection_id: "collection-programming",
  created_at: fromNow(-42),
  updated_at: fromNow(-3),
  last_viewed_at: fromNow(-1),
  related_note_ids: ["note-prog-002", "note-prog-003"],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

const NOTE_PROGRAMMING_2: Note = {
  id: "note-prog-002",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Refactor cost vs. rewrite cost",
  body:
    "Every refactor I've shipped succeeded because I left the old path working. The " +
    "moment we cut the old path we lose the safety net. TypeScript's interop is the " +
    "same idea applied to language boundaries.",
  format: "text",
  tags: ["typescript", "refactor", "engineering"],
  collection_id: "collection-programming",
  created_at: fromNow(-21),
  updated_at: fromNow(-5),
  last_viewed_at: fromNow(-2),
  related_note_ids: ["note-prog-001"],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

const NOTE_PROGRAMMING_3: Note = {
  id: "note-prog-003",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Optional-typing adoption pattern",
  body:
    "Optional typing (TypeScript, Python hints, Swift) works because it preserves the " +
    "escape hatch. Mandatory typing (Java, Haskell runtime) prioritises safety at the " +
    "cost of onboarding. The trade-off maps directly to community growth.",
  format: "markdown",
  tags: ["typescript", "python", "language-design"],
  collection_id: "collection-programming",
  created_at: fromNow(-7),
  updated_at: fromNow(-1),
  last_viewed_at: null,
  related_note_ids: [],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

/** "Books" collection — a single reading note. */
const NOTE_BOOK: Note = {
  id: "note-book-001",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Thinking in Systems — leverage points",
  body:
    "Meadows ranks leverage points: numbers, buffers, stocks-and-flows, delays, " +
    "feedback loops, system rules, self-organisation, goals, paradigm, transcending " +
    "paradigms. Most change efforts target the lowest tier and call it a strategy.",
  format: "rich_text",
  tags: ["books", "systems-thinking"],
  collection_id: "collection-books",
  created_at: fromNow(-30),
  updated_at: fromNow(-30),
  last_viewed_at: fromNow(-10),
  related_note_ids: [],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

/** "Orphan" note — no tags, no collection. The AI will surface it. */
const NOTE_ORPHAN: Note = {
  id: "note-orphan-001",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Voice memo transcript — thinking about the speech",
  body:
    "Transcribed. I want the talk to feel like a quiet walk — three ideas, " +
    "no fireworks, one question at the end. The audience should leave wanting " +
    "to think, not to act.",
  format: "voice",
  tags: [],
  collection_id: null,
  created_at: fromNow(-2),
  updated_at: fromNow(-2),
  last_viewed_at: null,
  related_note_ids: [],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

/** "Ideas" collection — two notes that relate. */
const NOTE_IDEA_1: Note = {
  id: "note-idea-001",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Calm productivity principle",
  body:
    "Calm productivity is not 'doing less'. It's doing the right thing without " +
    "raising your heartbeat. The signal that you picked the right thing is that the " +
    "work feels like a continuation of the day, not an interruption.",
  format: "markdown",
  tags: ["ideas", "productivity", "writing"],
  collection_id: "collection-ideas",
  created_at: fromNow(-14),
  updated_at: fromNow(-6),
  last_viewed_at: fromNow(-1),
  related_note_ids: ["note-idea-002"],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

const NOTE_IDEA_2: Note = {
  id: "note-idea-002",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Why 'one word' product principle",
  body:
    "Every product I admire has one word they own. The word is not a slogan; it's " +
    "a filter. If a feature can't be explained with that word, it doesn't ship. " +
    "Orovi's word might be 'calm'.",
  format: "text",
  tags: ["ideas", "product-design"],
  collection_id: "collection-ideas",
  created_at: fromNow(-4),
  updated_at: fromNow(-4),
  last_viewed_at: fromNow(-4),
  related_note_ids: ["note-idea-001"],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

/** Recent quick note — surfaces in the "Recently created" rail. */
const NOTE_QUICK: Note = {
  id: "note-quick-001",
  owner_id: "00000000-0000-4000-8000-000000000001",
  household_id: "00000000-0000-4000-8000-000000000002",
  title: "Tomorrow: 9am gym, then write the chapter",
  body: "Plan: gym → shower → chapter draft → review schedule → lunch. No meetings before noon.",
  format: "text",
  tags: ["logistics"],
  collection_id: null,
  created_at: fromNow(0),
  updated_at: fromNow(0),
  last_viewed_at: null,
  related_note_ids: [],
  related_goal_ids: [],
  related_task_ids: [],
  related_journal_ids: [],
};

export const SAMPLE_NOTES: Note[] = [
  NOTE_PROGRAMMING_1,
  NOTE_PROGRAMMING_2,
  NOTE_PROGRAMMING_3,
  NOTE_BOOK,
  NOTE_ORPHAN,
  NOTE_IDEA_1,
  NOTE_IDEA_2,
  NOTE_QUICK,
];

/**
 * `ALL_NOTES` exposes the same stream under a generic name for
 * tests that don't care about the SAMPLE prefix. The two arrays
 * share the same object identity, so a mutation test can't make
 * them diverge.
 */
export const ALL_NOTES: Note[] = SAMPLE_NOTES;

/* -------------------------------------------------------------------- */
/* Collections                                                          */
/* -------------------------------------------------------------------- */

export const SAMPLE_COLLECTIONS: Collection[] = [
  {
    id: "collection-programming",
    title: "Programming notes",
    description: "Patterns I want to remember forever.",
    kind: "programming",
    custom_kind_label: null,
    color: "teal",
    created_at: fromNow(-90),
    updated_at: fromNow(-1),
    note_count: 3,
    is_system: true,
  },
  {
    id: "collection-books",
    title: "Reading highlights",
    description: "One note per book — what levelled me up.",
    kind: "books",
    custom_kind_label: null,
    color: "amber",
    created_at: fromNow(-90),
    updated_at: fromNow(-30),
    note_count: 1,
    is_system: true,
  },
  {
    id: "collection-ideas",
    title: "Idea inbox",
    description: "Half-formed thoughts. Promote when they earn it.",
    kind: "ideas",
    custom_kind_label: null,
    color: "violet",
    created_at: fromNow(-30),
    updated_at: fromNow(-4),
    note_count: 2,
    is_system: false,
  },
];

/* -------------------------------------------------------------------- */
/* Connections                                                          */
/* -------------------------------------------------------------------- */

export const SAMPLE_CONNECTIONS: NoteConnection[] = [
  {
    id: "conn-001",
    source_note_id: "note-prog-001",
    target_note_id: "note-prog-002",
    kind: "elaborates",
    strength: 0.92,
    why_it_matters:
      "Refactor cost vs. rewrite cost is the same insight as TypeScript's interop — both preserve the old path.",
  },
  {
    id: "conn-002",
    source_note_id: "note-prog-001",
    target_note_id: "note-prog-003",
    kind: "extends",
    strength: 0.81,
    why_it_matters: "Optional typing is the general principle; TypeScript is the case study.",
  },
  {
    id: "conn-003",
    source_note_id: "note-idea-001",
    target_note_id: "note-idea-002",
    kind: "related",
    strength: 0.74,
    why_it_matters: "Both notes argue for a single-word filter that improves daily decisions.",
  },
];

/* -------------------------------------------------------------------- */
/* Clusters — what `findConnections` would surface                      */
/* -------------------------------------------------------------------- */

export const SAMPLE_CLUSTERS: KnowledgeCluster[] = [
  {
    id: "cluster-typescript",
    anchor_note_id: "note-prog-001",
    note_ids: ["note-prog-001", "note-prog-002", "note-prog-003"],
    title: "Optional typing",
    why_these_cluster:
      "Three notes that all argue adoption hinges on the escape hatch.",
    strength: 0.88,
  },
  {
    id: "cluster-product-voice",
    anchor_note_id: "note-idea-002",
    note_ids: ["note-idea-001", "note-idea-002", "note-orphan-001"],
    title: "Calm product voice",
    why_these_cluster:
      "A shared thread: the work should feel like a continuation of the day.",
    strength: 0.66,
  },
];

/* -------------------------------------------------------------------- */
/* Coaching insights — returned by `derive-knowledge-insights`         */
/* -------------------------------------------------------------------- */

export const SAMPLE_INSIGHTS: KnowledgeInsight[] = [
  {
    severity: "info",
    category: "growth",
    headline: "8 notes saved this month",
    body: "Your knowledge base grew the most this week on programming and calm-productivity themes.",
    cta: "Browse notes",
    ctaHref: "/knowledge",
  },
  {
    severity: "advisory",
    category: "orphan",
    headline: "1 note has no tag or collection",
    body: "Orphan notes drift — give them a home or they'll fade from memory.",
    cta: "Find the orphan",
    ctaHref: "/knowledge/note-orphan-001",
  },
];

/* -------------------------------------------------------------------- */
/* One-Click summary the AI would write                                 */
/* -------------------------------------------------------------------- */

export const SAMPLE_NOTE_SUMMARY: NoteSummary = {
  note_id: "note-prog-001",
  one_line:
    "TypeScript won not on types but on lowering the refactor cost through an interop escape hatch.",
  key_points: [
    "Optional typing beats mandatory typing for adoption.",
    "The escape hatch is the unlock.",
    "Refactor > rewrite when the old path keeps working.",
  ],
  action_items: [
    "Audit the next refactor for an escape-hatch step.",
  ],
  questions: [
    "What's the 'escape hatch' in this codebase's architecture?",
  ],
};
