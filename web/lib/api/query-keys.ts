/**
 * Orovi — TanStack Query key factory.
 *
 * Every query key flows through this module so:
 *   1. Cache invalidation is grep-able (`invalidateQueries({ queryKey: queryKeys.tasks.list() })`).
 *   2. Devtools shows grouped keys per domain.
 *   3. Re-keying after a contract change is a one-line edit.
 *
 * Convention: each domain has `.all`, `.list`, `.detail(id)`, etc. The
 * shape mirrors backend endpoints so the domain split matches the
 * FastAPI router split.
 */

// Type helper to extract readonly tuple types from the const object
type TupleKeys<T> = {
  [K in keyof T]: T[K] extends readonly (infer U)[] ? readonly U[] : never;
};

// The queryKeys object with explicit const assertion
const queryKeysObject = {
  principal: {
    all: ["principal"] as const,
    me: () => [...queryKeysObject.principal.all, "me"] as const,
  },
  tasks: {
    all: ["tasks"] as const,
    list: (filter?: Record<string, unknown>) =>
      [...queryKeysObject.tasks.all, "list", filter ?? {}] as const,
    detail: (id: string) => [...queryKeysObject.tasks.all, "detail", id] as const,
  },
  journal: {
    all: ["journal"] as const,
    today: () => [...queryKeysObject.journal.all, "today"] as const,
    detail: (id: string) => [...queryKeysObject.journal.all, "detail", id] as const,
    search: (query: string, tags?: string[]) =>
      [...queryKeysObject.journal.all, "search", query, ...(tags ?? [])] as const,
    calendar: (year: number, month: number) =>
      [...queryKeysObject.journal.all, "calendar", year, month] as const,
    recent: (limit: number) => [...queryKeysObject.journal.all, "recent", limit] as const,
  },
  ai: {
    all: ["ai"] as const,
    conversations: () => [...queryKeysObject.ai.all, "conversations"] as const,
    conversation: (id: string) => [...queryKeysObject.ai.all, "conversation", id] as const,
    memory: (includeArchived: boolean) =>
      [...queryKeysObject.ai.all, "memory", includeArchived] as const,
    summaries: (periodType?: string) =>
      [...queryKeysObject.ai.all, "summaries", periodType ?? "any"] as const,
    models: () => [...queryKeysObject.ai.all, "models"] as const,
  },
  health: {
    all: ["health"] as const,
    hub: () => [...queryKeysObject.health.all, "hub"] as const,
    ai: () => [...queryKeysObject.health.all, "ai"] as const,
  },
  /**
   * Hermes — the user's in-app agent. `list` is the run history,
   * `detail(id)` is one run with its step timeline.
   */
  agent: {
    all: ["agent"] as const,
    runs: () => [...queryKeysObject.agent.all, "runs"] as const,
    run: (id: string) => [...queryKeysObject.agent.all, "run", id] as const,
    capabilities: () => [...queryKeysObject.agent.all, "capabilities"] as const,
  },
  reading: {
    all: ["reading"] as const,
    list: () => [...queryKeysObject.reading.all, "list"] as const,
    detail: (id: string) => [...queryKeysObject.reading.all, "detail", id] as const,
    content: (id: string) => [...queryKeysObject.reading.all, "content", id] as const,
  },
  statistics: {
    all: ["statistics"] as const,
    overview: (range: string) =>
      [...queryKeysObject.statistics.all, "overview", range] as const,
    timeSeries: (range: string) =>
      [...queryKeysObject.statistics.all, "time-series", range] as const,
  },
  search: {
    all: ["search"] as const,
    global: (query: string) => [...queryKeysObject.search.all, "global", query] as const,
  },
  focus: {
    all: ["focus"] as const,
    sessions: () => [...queryKeysObject.focus.all, "sessions"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: (filter?: Record<string, unknown>) =>
      [...queryKeysObject.notifications.all, "list", filter ?? {}] as const,
    unreadCount: () => [...queryKeysObject.notifications.all, "unread-count"] as const,
  },
  /**
   * Habits — legacy daily-practice surface (Phase 2 mock store).
   * Kept for backward compatibility; new code should use routines.
   */
  habits: {
    all: ["habits"] as const,
    list: (filter?: Record<string, unknown>) =>
      [...queryKeysObject.habits.all, "list", filter ?? {}] as const,
    detail: (id: string) => [...queryKeysObject.habits.all, "detail", id] as const,
    history: (id: string, range: string) =>
      [...queryKeysObject.habits.all, "history", id, range] as const,
  },
  /**
   * Flexible Routines — weekly targets, no streaks, recovery-first.
   * Replaces habit tracking with ADHD/caregiver/neuroticism-friendly design.
   * Keys line up with hub `/api/v1/routines` endpoints.
   */
  routines: {
    all: ["routines"] as const,
    list: (filter?: Record<string, unknown>) =>
      [...queryKeysObject.routines.all, "list", filter ?? {}] as const,
    detail: (id: string) => [...queryKeysObject.routines.all, "detail", id] as const,
    completions: (id: string) => [...queryKeysObject.routines.all, "completions", id] as const,
    weeklyProgress: (id: string, weekStart?: string) =>
      [...queryKeysObject.routines.all, "progress", "weekly", id, weekStart ?? "current"] as const,
    dailySuggestions: (date: string, energy?: string) =>
      [...queryKeysObject.routines.all, "suggestions", date, energy ?? "medium"] as const,
  },
  /**
   * Calendar — schedule context for Orovi's recommendations. Backed
   * by the hub's `/api/v1/calendar/events` endpoints.
   */
  calendar: {
    all: ["calendar"] as const,
    list: (range?: { from?: string; to?: string }) =>
      [...queryKeysObject.calendar.all, "list", range ?? {}] as const,
    detail: (id: string) => [...queryKeysObject.calendar.all, "detail", id] as const,
    conflicts: (day: string) => [...queryKeysObject.calendar.all, "conflicts", day] as const,
  },
  /**
   * Goals — long-horizon destination pillar. Keys line up with the
   * upcoming hub endpoint; sub-views (milestones, momentum) live
   * under their own branches so devtools groups them clearly.
   */
  goals: {
    all: ["goals"] as const,
    list: (filter?: Record<string, unknown>) =>
      [...queryKeysObject.goals.all, "list", filter ?? {}] as const,
    detail: (id: string) => [...queryKeysObject.goals.all, "detail", id] as const,
    milestones: (id: string) =>
      [...queryKeysObject.goals.all, "milestones", id] as const,
    momentum: (id: string, weeks: number) =>
      [...queryKeysObject.goals.all, "momentum", id, weeks] as const,
  },
  /**
   * Waitlist — public beta capture. Keys for the live signup counter.
   */
  waitlist: {
    all: ["waitlist"] as const,
    count: () => [...queryKeysObject.waitlist.all, "count"] as const,
  },
} as const;

export const queryKeys = queryKeysObject;

// Type export for consumers who need the shape
export type QueryKeys = typeof queryKeysObject;
