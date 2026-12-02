import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";
import { deriveInsight, type Insight } from "@/components/ui/insight-rule";

/**
 * `<AiHome>` derivation engine — pure functions that collapse tasks,
 * journal, reading, and recent conversations into the eight panels
 * the AI Home renders. No React, no TanStack calls — each function
 * returns a frozen-from-inputs shape that the component tree reads.
 *
 * Each section is independent and pure. `deriveAiHome()` aggregates
 * the eight so the page composition only calls one function.
 */

export interface AiHomeInput {
  tasks: Task[];
  journalToday: JournalEntry | undefined;
  journalRecent: JournalEntry[];
  books: Book[];
  /** Injected for tests. Falls back to `new Date()` for production. */
  today?: Date;
}

export interface AiPrioritySuggestion {
  id: string;
  title: string;
  priority: Task["priority"];
  estimatedMinutes: number | null;
  progressPercent: number;
  href: string;
  /** Reason string the AI can show under the chip ("Suggested because…"). */
  reason: string;
}

export interface AiDeadlineRow {
  id: string;
  title: string;
  priority: Task["priority"];
  deadlineIso: string;
  daysUntil: number;
  href: string;
}

export interface AiAccomplishmentRow {
  id: string;
  title: string;
  completedAtIso: string;
}

export type AiOpportunityKind =
  | "first-journal"
  | "first-task"
  | "first-book"
  | "plan-week";

export interface AiOpportunity {
  kind: AiOpportunityKind;
  eyebrow: string;
  title: string;
  reason: string;
  ctaHref: string;
  ctaLabel: string;
}

export interface AiQuestionChip {
  id: string;
  label: string;
  prompt: string;
}

export interface AiMemoryLine {
  text: string;
  /** Lightweight confidence flag the UI can render as a small chip. */
  source: "tasks" | "journal" | "reading" | "conversations" | "general";
}

export interface AiHabitsStatus {
  /** The user's last reflection day, if any. */
  lastReflectionDate: Date | null;
  /** Days between the last reflection and today. */
  gapDays: number | null;
  /** Whether the user has reflected today (truthy when content non-empty). */
  reflectedToday: boolean;
  reflectionStreakDays: number;
}

export interface AiHome {
  greeting: { salutation: string; timeOfDay: "morning" | "afternoon" | "evening" | "late" };
  insight: Insight;
  memory: AiMemoryLine | null;
  priorities: AiPrioritySuggestion[];
  upcomingDeadlines: AiDeadlineRow[];
  habits: AiHabitsStatus;
  accomplishments: AiAccomplishmentRow[];
  opportunities: AiOpportunity[];
  questions: AiQuestionChip[];
}

const WINDOW_DAYS = 7;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function partOfTheDay(date: Date): AiHome["greeting"]["timeOfDay"] {
  const hour = date.getHours();
  if (hour < 5) return "late";
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  if (hour < 22) return "evening";
  return "late";
}

function salutationFor(part: AiHome["greeting"]["timeOfDay"]): string {
  switch (part) {
    case "morning":
      return "Good morning.";
    case "afternoon":
      return "Good afternoon.";
    case "evening":
      return "Good evening.";
    case "late":
      return "Late evening.";
  }
}

function diffDays(earlier: Date, later: Date): number {
  return Math.floor((later.getTime() - earlier.getTime()) / MS_PER_DAY);
}

function priorityRank(p: Task["priority"]): number {
  return { high: 0, medium: 1, low: 2 }[p];
}

function isOverdue(task: Task, now: Date): boolean {
  if (task.status === "completed" || task.status === "archived") return false;
  if (!task.deadline) return false;
  return new Date(task.deadline).getTime() < now.getTime();
}

function priorityReason(task: Task, now: Date): string {
  if (isOverdue(task, now)) {
    return `${task.estimated_minutes ?? 30} min — past its deadline.`;
  }
  if (task.deadline) {
    const days = diffDays(now, new Date(task.deadline));
    return days <= 1
      ? "Due today or tomorrow."
      : `Due in ${days} day${days === 1 ? "" : "s"}.`;
  }
  return task.priority === "high"
    ? "Flagged as urgent."
    : "Has your attention at the moment.";
}

export function derivePriorities(
  tasks: Task[],
  now: Date,
): AiPrioritySuggestion[] {
  const open = tasks
    .filter((t) => t.status !== "completed" && t.status !== "archived")
    .sort((a, b) => {
      const rank = priorityRank(a.priority) - priorityRank(b.priority);
      if (rank !== 0) return rank;
      const aTime = a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY;
      const bTime = b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY;
      return aTime - bTime;
    })
    .slice(0, 3);

  return open.map((task) => ({
    id: task.id,
    title: task.title,
    priority: task.priority,
    estimatedMinutes: task.estimated_minutes,
    progressPercent: task.progress_percent,
    href: `/tasks/${task.id}`,
    reason: priorityReason(task, now),
  }));
}

export function deriveUpcomingDeadlines(
  tasks: Task[],
  now: Date,
): AiDeadlineRow[] {
  return tasks
    .filter((t) => t.status !== "completed" && t.status !== "archived")
    .filter((t) => Boolean(t.deadline))
    .map((t) => ({
      id: t.id,
      title: t.title,
      priority: t.priority,
      deadlineIso: t.deadline ?? "",
      daysUntil: diffDays(now, new Date(t.deadline ?? now)),
      href: `/tasks/${t.id}`,
    }))
    .filter((row) => row.daysUntil >= -3 && row.daysUntil <= 14)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 5);
}

export function deriveAccomplishments(
  tasks: Task[],
  now: Date,
): AiAccomplishmentRow[] {
  const sevenDaysAgo = now.getTime() - WINDOW_DAYS * MS_PER_DAY;
  return tasks
    .filter((t) => t.status === "completed" && t.completed_at)
    .filter((t) => new Date(t.completed_at ?? "").getTime() >= sevenDaysAgo)
    .sort(
      (a, b) =>
        new Date(b.completed_at ?? "").getTime() -
        new Date(a.completed_at ?? "").getTime(),
    )
    .slice(0, 4)
    .map((t) => ({
      id: t.id,
      title: t.title,
      completedAtIso: t.completed_at ?? "",
    }));
}

export function deriveHabits(
  journalToday: JournalEntry | undefined,
  journalRecent: JournalEntry[],
  now: Date,
): AiHabitsStatus {
  const reflectedToday =
    !!journalToday &&
    typeof journalToday.content === "string" &&
    journalToday.content.trim().length > 0;
  let lastDate: Date | null = null;
  for (const entry of journalRecent) {
    const stamp = entry.updated_at ?? entry.created_at;
    if (!stamp) continue;
    const candidate = new Date(stamp);
    if (Number.isNaN(candidate.getTime())) continue;
    if (!lastDate || candidate > lastDate) lastDate = candidate;
  }
  const gapDays = lastDate ? diffDays(lastDate, now) : null;
  // Lightweight streak: count most-recent consecutive days with non-empty content.
  const streakDays = computeStreak(journalRecent, now);
  return {
    lastReflectionDate: lastDate,
    gapDays,
    reflectedToday,
    reflectionStreakDays: streakDays,
  };
}

function computeStreak(entries: JournalEntry[], now: Date): number {
  if (entries.length === 0) return 0;
  const daysWithContent = new Set<string>();
  for (const entry of entries) {
    if (typeof entry.content === "string" && entry.content.trim().length > 0) {
      const stamp = entry.updated_at ?? entry.created_at;
      if (!stamp) continue;
      const d = new Date(stamp);
      if (!Number.isNaN(d.getTime())) {
        daysWithContent.add(d.toISOString().slice(0, 10));
      }
    }
  }
  let streak = 0;
  for (let i = 0; i < 14; i++) {
    const probe = new Date(now.getTime() - i * MS_PER_DAY)
      .toISOString()
      .slice(0, 10);
    if (daysWithContent.has(probe)) {
      streak += 1;
    } else if (i === 0) {
      // Allow a single missed day (grace if user wrote yesterday but not yet today).
      continue;
    } else {
      break;
    }
  }
  return streak;
}

export function deriveMemoryLine(
  tasks: Task[],
  journalRecent: JournalEntry[],
  books: Book[],
  now: Date,
): AiMemoryLine | null {
  // Order by signal strength: most concrete first, fall back to softer
  // patterns only when nothing else is available. Confidence-flag the
  // source so the UI can render a small "based on…" chip.

  // Weekly-rhythm detection runs first — it picks up genuine user habits
  // ("You usually journal on Sundays.") without making the rest of the
  // cascade feel formulaic. Threshold is intentionally strict: at least
  // three distinct days on the same weekday across the last four weeks
  // is required, so a one-off streak can't read as a pattern.
  const pattern = deriveWeekdayPatternLine(journalRecent, now);
  if (pattern) return pattern;

  const completed = tasks.filter(
    (t) =>
      t.status === "completed" &&
      t.completed_at &&
      new Date(t.completed_at).getTime() >= now.getTime() - WINDOW_DAYS * MS_PER_DAY,
  ).length;
  if (completed >= 3) {
    return {
      text: `You've completed ${completed} priorities this week. The domain you're strongest in is ${
        topTaskType(tasks) ?? "general"
      }.`,
      source: "tasks",
    };
  }
  // Reading momentum
  const inProgress = books.filter((b) => b.status === "currently_reading");
  if (inProgress.length > 0) {
    const book = inProgress[0]!;
    return {
      text: `You're reading ${book.title} — ${book.current_page} of ${book.total_pages} pages.`,
      source: "reading",
    };
  }
  // Journal rhythm
  if (journalRecent.length >= 3) {
    const days = Array.from(
      new Set(
        journalRecent
          .map((e) =>
            new Date(e.updated_at ?? e.created_at ?? "")
              .toISOString()
              .slice(0, 10),
          )
          .filter((d) => d !== "1970-01-01"),
      ),
    ).length;
    if (days >= 3) {
      return {
        text: `You've written ${journalRecent.length} reflections across ${days} different days.`,
        source: "journal",
      };
    }
  }
  return {
    text: "I'm still learning the shape of your week. The more you use Orovi, the sharper these notes get.",
    source: "general",
  };
}

const WEEKDAYS = [
  "Sundays",
  "Mondays",
  "Tuesdays",
  "Wednesdays",
  "Thursdays",
  "Fridays",
  "Saturdays",
] as const;

/**
 * Weekly-rhythm detector — fires when the user has written on the
 * same weekday in ≥3 of the last 4 weeks.
 *
 * Uses `entry_date` first (the day the user associates with the
 * reflection) and falls back to `created_at` only if missing.
 * `updated_at` is intentionally ignored — editing a Sunday entry on
 * Tuesday should not register as a Tuesday write.
 *
 * Returns `null` if the rhythm hasn't crystallized yet. A two-week
 * streak does not count as a pattern; we want this to feel earned.
 */
export function deriveWeekdayPatternLine(
  journalRecent: JournalEntry[],
  now: Date,
): AiMemoryLine | null {
  const WINDOW_MS = 28 * MS_PER_DAY;
  const cutoff = now.getTime() - WINDOW_MS;
  // weekday (0=Sunday .. 6=Saturday) → distinct YYYY-MM-DD strings so
  // multiple writes on the same day dedupe to a single bucket entry.
  const buckets = new Map<number, Set<string>>();

  for (const entry of journalRecent) {
    if (
      typeof entry.content !== "string" ||
      entry.content.trim().length === 0
    ) {
      continue;
    }

    // `entry_date` is a YYYY-MM-DD calendar field (no timezone). Parse
    // it as LOCAL date so `getDay()` returns the weekday the user
    // recorded — `new Date('2026-07-26')` would otherwise interpret the
    // string as UTC midnight and roll forward a day for users west of
    // UTC, silently misclassifying their habit.
    let weekday: number | null = null;
    let dayKey: string | null = null;

    if (entry.entry_date) {
      const parts = entry.entry_date.split("-").map(Number);
      if (
        parts.length === 3 &&
        parts.every((n) => Number.isFinite(n))
      ) {
        const [y, m, d] = parts as [number, number, number];
        const localDate = new Date(y, m - 1, d);
        if (
          !Number.isNaN(localDate.getTime()) &&
          localDate.getTime() >= cutoff
        ) {
          weekday = localDate.getDay();
          dayKey = entry.entry_date;
        }
      }
    }

    // Fall back to `created_at` only when `entry_date` is missing.
    // `created_at` is a UTC ISO datetime, so use `getUTCDay()`.
    if (weekday === null && entry.created_at) {
      const iso = new Date(entry.created_at);
      if (!Number.isNaN(iso.getTime()) && iso.getTime() >= cutoff) {
        weekday = iso.getUTCDay();
        dayKey = iso.toISOString().slice(0, 10);
      }
    }

    if (weekday === null || dayKey === null) continue;

    let bucket = buckets.get(weekday);
    if (!bucket) {
      bucket = new Set();
      buckets.set(weekday, bucket);
    }
    bucket.add(dayKey);
  }

  // Pick the weekday with the most distinct days; ties resolve to the
  // smallest weekday index (Sunday first — culturally the most common
  // reflection day) so output is deterministic across runtimes.
  let best: { weekday: number; count: number } | null = null;
  for (const [weekday, days] of buckets.entries()) {
    if (days.size < 3) continue;
    if (
      !best ||
      days.size > best.count ||
      (days.size === best.count && weekday < best.weekday)
    ) {
      best = { weekday, count: days.size };
    }
  }
  if (!best) return null;
  return {
    text: `You usually journal on ${WEEKDAYS[best.weekday]}.`,
    source: "journal",
  };
}

function topTaskType(tasks: Task[]): string | null {
  const counts = new Map<string, number>();
  for (const task of tasks) {
    counts.set(task.task_type ?? "personal", (counts.get(task.task_type ?? "personal") ?? 0) + 1);
  }
  let top: string | null = null;
  let topCount = 0;
  for (const [type, count] of counts.entries()) {
    if (count > topCount) {
      top = type.replace(/[-_]+/g, " ");
      topCount = count;
    }
  }
  return top;
}

export function deriveOpportunities(
  tasks: Task[],
  journalRecent: JournalEntry[],
  books: Book[],
): AiOpportunity[] {
  const out: AiOpportunity[] = [];
  if (tasks.length === 0) {
    out.push({
      kind: "first-task",
      eyebrow: "First step",
      title: "Add your first priority",
      reason: "The AI Home surfaces everything around what you need to focus on. Capture one to begin.",
      ctaHref: "/tasks?new=1",
      ctaLabel: "Capture a priority",
    });
  }
  if (journalRecent.length === 0) {
    out.push({
      kind: "first-journal",
      eyebrow: "First reflection",
      title: "Write your first entry",
      reason: "Even two sentences today would set the tone. Orovi's insights come from what's actually on your mind.",
      ctaHref: "/journal",
      ctaLabel: "Open the journal",
    });
  }
  if (books.length === 0) {
    out.push({
      kind: "first-book",
      eyebrow: "First book",
      title: "Add something you're reading",
      reason: "Reading context lets Orovi spot when a chapter payoff is overdue.",
      ctaHref: "/reading?new=1",
      ctaLabel: "Add a book",
    });
  }
  if (out.length === 0) {
    // Already has data — offer "plan my week" as a soft CTA.
    out.push({
      kind: "plan-week",
      eyebrow: "Weekly plan",
      title: "Plan the next seven days",
      reason: "A 90-second review of your week before Monday pays off across the whole day.",
      ctaHref: "/chat?prefill=Plan%20my%20week",
      ctaLabel: "Ask Orovi to plan",
    });
  }
  return out;
}

export function deriveQuestions(
  tasks: Task[],
  books: Book[],
  habits: AiHabitsStatus,
): AiQuestionChip[] {
  const out: AiQuestionChip[] = [];

  if (tasks.filter((t) => t.status !== "completed").length > 0) {
    out.push({
      id: "what-now",
      label: "What should I do next?",
      prompt: "What should I do next, and why?",
    });
  }
  if (books.some((b) => b.status === "currently_reading")) {
    out.push({
      id: "summarize-books",
      label: "Get a reading digest",
      prompt: "Summarize what I'm currently reading and call out anything overdue.",
    });
  }
  if (habits.gapDays !== null && habits.gapDays >= 2) {
    out.push({
      id: "re-anchor",
      label: "Help me re-anchor",
      prompt:
        "It's been a few days since I reflected. Help me reconnect without writing a long entry.",
    });
  }
  out.push({
    id: "plan-week",
    label: "Plan my week",
    prompt: "Plan my week based on what's already on my plate.",
  });
  if (out.length < 4) {
    out.push({
      id: "organize",
      label: "Help me organize",
      prompt: "Look across my tasks, journal, and reading and tell me what to focus on this week.",
    });
  }
  return out.slice(0, 6);
}

export function deriveAiHome(input: AiHomeInput): AiHome {
  const now = input.today ?? new Date();
  const part = partOfTheDay(now);
  const insight = deriveInsight({
    tasks: input.tasks,
    journalToday: input.journalToday,
    journalRecent: input.journalRecent,
    books: input.books,
    today: now,
  });

  const habits = deriveHabits(input.journalToday, input.journalRecent, now);
  const memory = deriveMemoryLine(input.tasks, input.journalRecent, input.books, now);
  const priorities = derivePriorities(input.tasks, now);
  const upcomingDeadlines = deriveUpcomingDeadlines(input.tasks, now);
  const accomplishments = deriveAccomplishments(input.tasks, now);
  const opportunities = deriveOpportunities(input.tasks, input.journalRecent, input.books);
  const questions = deriveQuestions(input.tasks, input.books, habits);

  return {
    greeting: { salutation: salutationFor(part), timeOfDay: part },
    insight,
    memory,
    priorities,
    upcomingDeadlines,
    habits,
    accomplishments,
    opportunities,
    questions,
  };
}

export const __testables = {
  computeStreak,
  deriveMemoryLine,
  deriveWeekdayPatternLine,
  derivePriorities,
  deriveUpcomingDeadlines,
  deriveAccomplishments,
  deriveHabits,
  deriveOpportunities,
  deriveQuestions,
};
