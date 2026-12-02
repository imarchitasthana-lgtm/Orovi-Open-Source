import type { CommandAnswer, CommandResult, SearchIntent } from "./types";
import type { QuickAction, SearchHit } from "@/lib/api/search";
import { SEARCH_HIT_CATEGORY_TO_KIND } from "./types";

/**
 * Orovi — search intelligence-layer fixtures.
 *
 * `SEARCH_FIXTURE_NOW` pins every relative date so derivations
 * are deterministic. The 11 SAMPLE_INDEX entries span every
 * `SearchableKind` so the dashboard previews a real cross-pillar
 * mix (one entry per kind + Writing as a learning/route repeat).
 *
 * Every fixture is a no-more-than-additive extension of the
 * upstream `SearchHit` so swapping to a live hook is mechanical.
 */

export const SEARCH_FIXTURE_NOW = new Date("2026-08-05T10:00:00.000Z");
export const SEARCH_FIXTURE_DAY_MS = 24 * 60 * 60 * 1000;

/** Build an ISO stamp n days from SEARCH_FIXTURE_NOW (negative = past). */
export function fromNow(daysFromNow: number): string {
  return new Date(
    SEARCH_FIXTURE_NOW.getTime() + daysFromNow * SEARCH_FIXTURE_DAY_MS,
  ).toISOString();
}

// ---------------------------------------------------------------------------
// SAMPLE_INDEX — every SearchableKind × existing upstream categories.
// ---------------------------------------------------------------------------

export const SAMPLE_INDEX: SearchHit[] = [
  {
    id: "task-1",
    title: "Review Q3 goals",
    subtitle: "Work",
    category: "Tasks",
    icon: "CheckCircle2",
    status: "overdue",
    preview: "Compare current progress against the objectives set in June.",
    breadcrumbs: ["Tasks", "Work"],
    lastUpdated: fromNow(-2),
    href: "/tasks/task-1",
  },
  {
    id: "goal-1",
    title: "Read 24 books this year",
    subtitle: "Yearly goal",
    category: "Goals",
    icon: "Target",
    status: "on-track",
    preview: "18 of 24 books complete.",
    breadcrumbs: ["Goals"],
    lastUpdated: fromNow(-10),
    href: "/goals/goal-1",
  },
  {
    id: "project-1",
    title: "Orovi mobile client",
    subtitle: "Active project",
    category: "Projects",
    icon: "FolderKanban",
    status: "active",
    preview: "Tablet-first React Native wrapper for the web shell.",
    breadcrumbs: ["Projects"],
    lastUpdated: fromNow(-5),
    href: "/projects/project-1",
  },
  {
    id: "event-1",
    title: "Q3 strategy offsite",
    subtitle: "Calendar",
    category: "Events",
    icon: "Calendar",
    status: "next-week",
    preview: "Two-day planning session with the cross-functional lead group.",
    breadcrumbs: ["Calendar", "Work"],
    lastUpdated: fromNow(-3),
    href: "/calendar/event-1",
  },
  {
    id: "journal-1",
    title: "Reflections on focus",
    subtitle: "July 28, 2026",
    category: "Journal",
    icon: "BookOpen",
    preview: "Deep work sessions felt easier after moving the reading block to the afternoon.",
    breadcrumbs: ["Journal"],
    lastUpdated: fromNow(-7),
    href: "/journal/journal-1",
  },
  {
    id: "book-1",
    title: "Thinking in Systems",
    subtitle: "Donella H. Meadows",
    category: "Reading",
    icon: "BookMarked",
    status: "reading",
    preview: "Progress: 142 of 240 pages — feedback loops chapter 4.",
    breadcrumbs: ["Reading"],
    lastUpdated: fromNow(-1),
    href: "/reading/book-1",
  },
  {
    id: "note-1",
    title: "AI automation ideas",
    subtitle: "Knowledge",
    category: "Notes",
    icon: "FileText",
    preview: "Three workflows to remove from product reviews this quarter.",
    breadcrumbs: ["Knowledge", "AI"],
    lastUpdated: fromNow(-12),
    href: "/knowledge/note-1",
  },
  {
    id: "chat-1",
    title: "Planning the week",
    subtitle: "AI Chat",
    category: "AI Chats",
    icon: "MessageSquare",
    preview: "Drafted a weekly schedule around deep work blocks.",
    breadcrumbs: ["Chat"],
    lastUpdated: fromNow(-2),
    href: "/chat/chat-1",
  },
  {
    id: "memory-1",
    title: "Better focus after morning runs",
    subtitle: "Memory",
    category: "Memories",
    icon: "Brain",
    preview: "Repeated pattern across journal entries.",
    breadcrumbs: ["Memories"],
    lastUpdated: fromNow(-1),
    href: "/memory",
  },
  {
    id: "settings-1",
    title: "Appearance settings",
    subtitle: "Settings",
    category: "Settings",
    icon: "Palette",
    preview: "Theme, density, and accent color preferences.",
    breadcrumbs: ["Settings"],
    lastUpdated: fromNow(-5),
    href: "/settings/appearance",
  },
  {
    id: "route-knowledge",
    title: "Search across your knowledge",
    subtitle: "Routes",
    category: "Insights",
    icon: "Search",
    preview: "Find any note by title, tag, or content.",
    breadcrumbs: ["Routes"],
    lastUpdated: fromNow(-30),
    href: "/knowledge",
  },
];

export const ALL_SEARCH_RESULTS: SearchHit[] = SAMPLE_INDEX;

// ---------------------------------------------------------------------------
// Build CommandResult[] projections — every SAMPLE_INDEX entry lifted
// into the intelligence shape with defaults.
// ---------------------------------------------------------------------------

function projectToCommandResult(hit: SearchHit, score = 0.5, lastUsedAt = hit.lastUpdated ?? null): CommandResult {
  const kind = SEARCH_HIT_CATEGORY_TO_KIND[hit.category] ?? "route";
  return {
    ...hit,
    kind,
    score,
    last_used_at: lastUsedAt ? new Date(lastUsedAt) : null,
  };
}

export const SAMPLE_COMMAND_RESULTS: CommandResult[] = SAMPLE_INDEX.map((hit, idx) =>
  projectToCommandResult(hit, Math.max(0.1, 1 - idx * 0.07)),
);

export const ALL_COMMAND_RESULTS: CommandResult[] = SAMPLE_COMMAND_RESULTS;

// ---------------------------------------------------------------------------
// SAMPLE_QUICK_ACTIONS — pinned commands surfaced when the omnibar is idle.
// ---------------------------------------------------------------------------

export const SAMPLE_QUICK_ACTIONS: QuickAction[] = [
  { id: "qa-create-task", label: "Create task", href: "/tasks/new", icon: "Plus", shortcut: "Create" },
  { id: "qa-create-project", label: "Create project", href: "/projects/new", icon: "FolderPlus", shortcut: "Create" },
  { id: "qa-new-journal", label: "New journal entry", href: "/journal/today", icon: "BookOpen", shortcut: "Create" },
  { id: "qa-open-memory", label: "Open Memory Center", href: "/memory", icon: "Brain", shortcut: "Open" },
  { id: "qa-plan-week", label: "Plan my week (Ask AI)", href: "/chat?prefill=Plan my week", icon: "Sparkles", shortcut: "Ask AI" },
];

export const ALL_QUICK_ACTIONS: QuickAction[] = SAMPLE_QUICK_ACTIONS;

// ---------------------------------------------------------------------------
// SAMPLE_INTENTS — one example per CommandMode.
// ---------------------------------------------------------------------------

export const SAMPLE_INTENTS: SearchIntent[] = [
  { kind: "search", raw: "tasks about AI", query: "ai", tag_filters: [], kind_filters: ["task"] },
  { kind: "search", raw: "go", query: "go", tag_filters: [], kind_filters: [] },
  { kind: "action", verb: "create-task" },
  { kind: "ai-summarize", question: "Find my business notes" },
  { kind: "ai-summarize", question: "What did I write about learning programming?" },
];

// ---------------------------------------------------------------------------
// SAMPLE_RECENT_QUERIES — surface the autorecall strip on idle.
// ---------------------------------------------------------------------------

export const SAMPLE_RECENT_QUERIES: string[] = [
  "tasks due this week",
  "AI automation",
  "Q3 strategy",
  "morning routine",
];

// ---------------------------------------------------------------------------
// SAMPLE_AI_ANSWERS — example AI summary shape.
// ---------------------------------------------------------------------------

export const SAMPLE_AI_ANSWERS: CommandAnswer[] = [
  {
    mode: "ai-summarize",
    query: "Find my business notes",
    headline: "14 notes relate to your business idea.",
    themes: ["AI automation", "Website services", "Startup ideas"],
    bullets: [
      "AI automation ideas (note-1): three workflows worth removing from product reviews.",
      "Orovi launch project (project-1): a tablet-first React Native wrapper for the web shell.",
      "Half-marathon goal (goal-1): a fitness tie-in you wrote about in journal (journal-1).",
    ],
    sources: SAMPLE_COMMAND_RESULTS.slice(0, 3),
    confidence: "high",
    generated_at: SEARCH_FIXTURE_NOW,
  },
  {
    mode: "ai-summarize",
    query: "Summarize my journal from July",
    headline: "Six entries from July tell the same story.",
    themes: ["Focus", "Reflection"],
    bullets: [
      "You consistently performed deep work in the morning.",
      "You closed days with a short reflection rather than a long-form entry.",
      "Your reading block moved to the afternoon and you wrote that focus improved.",
    ],
    sources: SAMPLE_COMMAND_RESULTS.slice(0, 2),
    confidence: "medium",
    generated_at: SEARCH_FIXTURE_NOW,
  },
];

// ---------------------------------------------------------------------------
// SAMPLE_TAG_FILTERS — surfaced via the `#` prefix-token parser.
// ---------------------------------------------------------------------------

export const SAMPLE_TAG_FILTERS: string[] = [
  "focus",
  "ai",
  "fitness",
  "product",
  "work",
  "personal",
];
