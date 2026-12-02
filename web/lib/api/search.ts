import { z } from "zod";

import { apiCall } from "@/lib/api/client";

/**
 * Orovi — Global Search API contract.
 *
 * Search is hub-owned: `searchGlobal` calls `GET /api/v1/search`, which
 * indexes rows the caller actually owns (tasks, goals, journal entries,
 * AI conversations). There is deliberately no client-side index of user
 * data here — the old module shipped a hardcoded `MOCK_SEARCH_INDEX`
 * that surfaced invented tasks/goals/journal entries, which has been
 * removed.
 */

export const searchHitSchema = z.object({
  id: z.string(),
  title: z.string(),
  subtitle: z.string().optional(),
  category: z.string(),
  icon: z.string().optional(),
  status: z.string().optional(),
  preview: z.string().optional(),
  breadcrumbs: z.array(z.string()).optional(),
  lastUpdated: z.string().optional(),
  href: z.string(),
});

export const searchGroupSchema = z.object({
  category: z.string(),
  items: z.array(searchHitSchema),
});

export const searchResponseSchema = z.object({
  groups: z.array(searchGroupSchema),
  total: z.number().int().nonnegative(),
});

export type SearchHit = z.infer<typeof searchHitSchema>;
export type SearchGroup = z.infer<typeof searchGroupSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;

export interface QuickAction {
  id: string;
  label: string;
  shortcut?: string;
  icon?: string;
  href: string;
}

/** Default quick actions / commands surfaced when the search query is empty. */
export const defaultQuickActions: QuickAction[] = [
  {
    id: "open-dashboard",
    label: "Open dashboard",
    href: "/dashboard",
    icon: "LayoutDashboard",
    shortcut: "Home",
  },
  {
    id: "quick-capture",
    label: "Capture a task or thought",
    href: "/capture",
    icon: "Plus",
    shortcut: "Ctrl / ⌘ Shift C",
  },
  { id: "open-notes", label: "Open notes", href: "/notes", icon: "BookOpen", shortcut: "Open" },
  {
    id: "getting-started",
    label: "Getting started",
    href: "/getting-started",
    icon: "LayoutDashboard",
    shortcut: "Help",
  },
  {
    id: "import-tasks",
    label: "Import tasks",
    href: "/tasks/import",
    icon: "CheckCircle2",
    shortcut: "Import",
  },
  { id: "create-task", label: "Create task", href: "/tasks/new", icon: "Plus", shortcut: "Create" },
  {
    id: "create-project",
    label: "Create project",
    href: "/projects/new",
    icon: "FolderKanban",
    shortcut: "Create",
  },
  {
    id: "new-journal-entry",
    label: "New journal entry",
    href: "/journal/today",
    icon: "BookOpen",
    shortcut: "Create",
  },
  {
    id: "continue-reading",
    label: "Continue reading",
    href: "/reading",
    icon: "BookMarked",
    shortcut: "Open",
  },
  {
    id: "start-chat",
    label: "Start AI chat",
    href: "/chat",
    icon: "MessageSquare",
    shortcut: "Open",
  },
  {
    id: "open-statistics",
    label: "Open statistics",
    href: "/statistics",
    icon: "BarChart3",
    shortcut: "Open",
  },
  {
    id: "open-settings",
    label: "Open settings",
    href: "/settings",
    icon: "Settings",
    shortcut: "Open",
  },
];

/**
 * AI-specific commands surfaced in the command palette under an
 * “AI commands” group. Each entry deep-links into the chat
 * composer with a `?prefill=` query so the existing chat surface
 * picks the message up and streams a response.
 */
export const aiCommands: QuickAction[] = [
  {
    id: "ai-plan-week",
    label: "Plan my week",
    href: `/chat?prefill=${encodeURIComponent("Plan my week with what's already on my plate.")}`,
    icon: "CalendarRange",
    shortcut: "Ask AI",
  },
  {
    id: "ai-what-now",
    label: "What should I do next?",
    href: `/chat?prefill=${encodeURIComponent("What's the single most important thing I should do today, and why?")}`,
    icon: "Sparkles",
    shortcut: "Ask AI",
  },
  {
    id: "ai-summarize-notes",
    label: "Summarize today's notes",
    href: `/chat?prefill=${encodeURIComponent("Summarize today's notes and journal entries in two paragraphs.")}`,
    icon: "FileText",
    shortcut: "Ask AI",
  },
  {
    id: "ai-create-project",
    label: "Help me create a project",
    href: `/chat?prefill=${encodeURIComponent("Help me outline a new project — name, scope, and three next steps.")}`,
    icon: "FolderPlus",
    shortcut: "Ask AI",
  },
  {
    id: "ai-find-notes",
    label: "Find something I wrote",
    href: `/chat?prefill=${encodeURIComponent("Search across my notes, journal, and reading for the topic I describe.")}`,
    icon: "Search",
    shortcut: "Ask AI",
  },
  {
    id: "ai-schedule-deep-work",
    label: "Schedule deep work",
    href: `/chat?prefill=${encodeURIComponent("Block a 90-minute deep-work session for me this week.")}`,
    icon: "TimerReset",
    shortcut: "Ask AI",
  },
  {
    id: "ai-show-overdue",
    label: "Show overdue tasks",
    href: `/chat?prefill=${encodeURIComponent("Show my overdue tasks and suggest the smallest reasonable triage plan.")}`,
    icon: "ListTodo",
    shortcut: "Ask AI",
  },
];

export interface SearchOptions {
  signal?: AbortSignal;
}

/**
 * Query the hub's global search endpoint.
 *
 * Returns categorized, ranked hits over the caller's own tasks, goals,
 * journal entries, and AI conversations. Empty queries are rejected
 * server-side (422); callers should not fire this with a blank query.
 */
export async function searchGlobal(
  query: string,
  options: SearchOptions = {},
): Promise<SearchResponse> {
  return apiCall<SearchResponse>({
    path: "/api/v1/search",
    method: "GET",
    query: { q: query },
    schema: searchResponseSchema,
    signal: options.signal,
  });
}
