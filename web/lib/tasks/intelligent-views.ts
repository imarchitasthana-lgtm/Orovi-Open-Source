import type { Task, TaskStatus } from "@/lib/api/tasks";

/**
 * Orovi — intelligent task views.
 *
 * The user spec asks for "intelligent views" that replace complicated
 * filter UIs with named modes: Today, This Week, High Impact, Quick
 * Wins, Waiting, Deep Work, Needs Review, Recently Added, AI
 * Suggested. Each view is a pure `(tasks, now) → filtered tasks`
 * predicate plus a label and a friendly empty-state copy.
 *
 * The factory pattern means the same `ViewKey` drives both the
 * segmented control on the route AND a downstream list filter.
 * Adding a new view = adding a row here.
 */

export const VIEW_KEYS = [
  "today",
  "this_week",
  "high_impact",
  "quick_wins",
  "waiting",
  "deep_work",
  "needs_review",
  "recently_added",
  "ai_suggested",
] as const;

export type ViewKey = (typeof VIEW_KEYS)[number];

export interface IntelligentView {
  key: ViewKey;
  /** Short label for segmented control chips. */
  label: string;
  /** Long-form description shown in tooltips / docs. */
  blurb: string;
  /** Predicate over tasks + the current time. */
  apply: (tasks: Task[], now: Date) => Task[];
  /** Stable sort within the view (no `now` arg — sorters receive pair). */
  sort: (a: Task, b: Task) => number;
  /** Empty-state copy when the view returns zero tasks. */
  empty: {
    title: string;
    description: string;
  };
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MAX_AI_PICKS = 12;

const isOpen = (status: TaskStatus): boolean => status === "pending" || status === "in_progress";

/** `due_asc` semantics: no deadline sorts to the bottom. */
const byDeadline = (a: Task, b: Task): number => {
  const aT = a.deadline ? new Date(a.deadline).getTime() : Infinity;
  const bT = b.deadline ? new Date(b.deadline).getTime() : Infinity;
  if (aT !== bT) return aT - bT;
  return a.title.localeCompare(b.title);
};

/** `priority` semantics: high first, then by deadline, then by title. */
const byPriority = (a: Task, b: Task): number => {
  const rank = { high: 0, medium: 1, low: 2 } as const;
  const aR = rank[a.priority] ?? 3;
  const bR = rank[b.priority] ?? 3;
  if (aR !== bR) return aR - bR;
  return byDeadline(a, b);
};

const daysAgo = (now: Date, isoDate: string): number => {
  const stamp = new Date(isoDate);
  if (Number.isNaN(stamp.getTime())) return Number.POSITIVE_INFINITY;
  return Math.floor((now.getTime() - stamp.getTime()) / MS_PER_DAY);
};

export const views: Record<ViewKey, IntelligentView> = {
  today: {
    key: "today",
    label: "Today",
    blurb: "Open work with a deadline today or overdue.",
    apply: (tasks, now) => {
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      const tomorrow = new Date(todayStart);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowStart = tomorrow.getTime();
      return tasks.filter((task) => {
        if (!isOpen(task.status)) return false;
        if (task.deadline === null) return false;
        const t = new Date(task.deadline).getTime();
        return t < tomorrowStart;
      });
    },
    sort: byPriority,
    empty: {
      title: "Nothing on the runway",
      description: "You're clear for the day. Add a task, or step away with intention.",
    },
  },

  this_week: {
    key: "this_week",
    label: "This week",
    blurb: "Open work overdue or due in the next seven days.",
    apply: (tasks, now) => {
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      const nextWeek = new Date(todayStart);
      nextWeek.setDate(nextWeek.getDate() + 7);
      const horizon = nextWeek.getTime();
      return tasks.filter((task) => {
        if (!isOpen(task.status)) return false;
        if (task.deadline === null) return false;
        const t = new Date(task.deadline).getTime();
        return t < horizon;
      });
    },
    sort: byDeadline,
    empty: {
      title: "Open week is empty",
      description: "Plan less, ship more. Add the one thing that matters this week.",
    },
  },

  high_impact: {
    key: "high_impact",
    label: "High impact",
    blurb: "Work flagged as high priority.",
    apply: (tasks) => tasks.filter((task) => isOpen(task.status) && task.priority === "high"),
    sort: byDeadline,
    empty: {
      title: "No high-impact work open",
      description: "Quiet on the critical front. A good signal.",
    },
  },

  quick_wins: {
    key: "quick_wins",
    label: "Quick wins",
    blurb: "Open work estimated at under 25 minutes.",
    apply: (tasks) =>
      tasks.filter(
        (task) =>
          isOpen(task.status) &&
          task.estimated_minutes !== null &&
          task.estimated_minutes > 0 &&
          task.estimated_minutes < 25,
      ),
    sort: (a, b) => {
      const aMin = a.estimated_minutes ?? 0;
      const bMin = b.estimated_minutes ?? 0;
      if (aMin !== bMin) return aMin - bMin;
      return byPriority(a, b);
    },
    empty: {
      title: "No quick wins queued",
      description: "Add an estimated duration below 25 min to capture small wins here.",
    },
  },

  waiting: {
    key: "waiting",
    label: "Needs planning",
    blurb: "Open work missing a deadline or time estimate.",
    apply: (tasks) =>
      tasks.filter(
        (task) => isOpen(task.status) && (task.deadline === null || task.estimated_minutes == null),
      ),
    sort: byPriority,
    empty: {
      title: "Nothing waiting on anyone",
      description: "No open work is drifting without a deadline.",
    },
  },

  deep_work: {
    key: "deep_work",
    label: "Deep work",
    blurb: "Open work estimated at 60 minutes or more.",
    apply: (tasks) =>
      tasks.filter(
        (task) =>
          isOpen(task.status) && task.estimated_minutes !== null && task.estimated_minutes >= 60,
      ),
    sort: byDeadline,
    empty: {
      title: "No deep-work blocks queued",
      description: "Surface the heavy lift by adding an estimate above 60 minutes.",
    },
  },

  needs_review: {
    key: "needs_review",
    label: "Needs review",
    blurb: "Unfinished work created at least two weeks ago.",
    apply: (tasks, now) =>
      tasks.filter((task) => {
        if (!isOpen(task.status)) return false;
        // Fall through if `created_at` hasn't shipped on this backend
        // revision — views must never fabricate rows; they simply show
        // fewer tasks until the field is present.
        if (!task.created_at) return false;
        return daysAgo(now, task.created_at) >= 14;
      }),
    // Sort comparator is intentionally deadline-based (a now-free
    // stable signal): overdue tasks float up so the user sees the ones
    // they should investigate first.
    sort: byDeadline,
    empty: {
      title: "Nothing overdue for review",
      description: "Every open task is fresh. A nice place to be.",
    },
  },

  recently_added: {
    key: "recently_added",
    label: "Recently added",
    blurb: "Work created in the last 48 hours.",
    apply: (tasks, now) =>
      tasks.filter((task) => {
        if (!isOpen(task.status)) return false;
        if (!task.created_at) return false;
        const age = now.getTime() - new Date(task.created_at).getTime();
        return age >= 0 && age <= 2 * MS_PER_DAY;
      }),
    sort: (a, b) => {
      // Tasks without `created_at` sort last so the view remains
      // monotonic rather than throwing or fabricating timestamps.
      const aT = a.created_at ? new Date(a.created_at).getTime() : 0;
      const bT = b.created_at ? new Date(b.created_at).getTime() : 0;
      if (aT !== bT) return bT - aT;
      return a.title.localeCompare(b.title);
    },
    empty: {
      title: "No fresh work in the last two days",
      description: "Capture something new — even a sentence is enough to start.",
    },
  },

  ai_suggested: {
    key: "ai_suggested",
    label: "AI suggested",
    blurb: "Open work Orovi recommends you address first.",
    apply: (tasks, now) => {
      const open = tasks.filter((task) => isOpen(task.status));
      const ranked = open
        .map((task) => ({ task, score: scoreTask(task, now) }))
        .sort((a, b) => b.score - a.score);
      return ranked.slice(0, MAX_AI_PICKS).map(({ task }) => task);
    },
    // Sort comparator receives only (a, b). Priority rank + title
    // tiebreaker keeps the comparator deterministic without an
    // injected `now` argument. Preferred over an epoch fallback which
    // would collapse the deadline signal into a constant.
    sort: (a, b) => {
      const rank = { high: 0, medium: 1, low: 2 } as const;
      const aR = rank[a.priority] ?? 3;
      const bR = rank[b.priority] ?? 3;
      if (aR !== bR) return aR - bR;
      return a.title.localeCompare(b.title);
    },
    empty: {
      title: "Orovi has no recommendations yet",
      description: "Add a deadline or estimate so we can rank what matters next.",
    },
  },
};

/**
 * Resolves a view from the URL slug. Falls back to `today` for unknown
 * keys so the page never renders an empty chip.
 */
export function resolveView(slug: string | null | undefined): IntelligentView {
  if (slug && (VIEW_KEYS as readonly string[]).includes(slug)) {
    return views[slug as ViewKey];
  }
  return views.today;
}

/**
 * Helper used by both the AI-suggested view AND the focus picker so
 * both surfaces stay in lock-step. Higher score = more urgent.
 */
export function scoreTask(task: Task, now: Date): number {
  if (!isOpen(task.status)) return Number.NEGATIVE_INFINITY;
  let score = 0;

  if (task.deadline) {
    const hours = (new Date(task.deadline).getTime() - now.getTime()) / (60 * 60 * 1000);
    if (hours <= 0) score += 1000;
    else if (hours < 24) score += 700;
    else if (hours < 72) score += 400;
    else if (hours < 24 * 7) score += 200;
    else score += 50;
  }

  const priorityWeight = { high: 300, medium: 150, low: 50 } as const;
  score += priorityWeight[task.priority] ?? 0;

  if (task.estimated_minutes !== null && task.estimated_minutes > 0) {
    if (task.estimated_minutes > 120) score -= 50;
  }

  // Mild nudge for fresh work when the backend ships `created_at`.
  // Without the field we do not synthesise one.
  if (task.created_at) {
    const ageDays = daysAgo(now, task.created_at);
    if (ageDays <= 2) score += 25;
  }

  return score;
}

/** Exposed for unit tests + sibling modules. */
export const __testables = {
  scoreTask,
  views,
  VIEW_KEYS,
  daysAgo,
};
