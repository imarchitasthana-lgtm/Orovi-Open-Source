import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";
import type { Book } from "@/lib/api/reading";

/**
 * Pure insight-derivation engine for the dashboard's centerpiece card.
 *
 * The frontend reads real task/journal/reading data (no LLM call —
 * we are running entirely client-side at this phase) and picks one
 * `Insight` based on a priority-ordered rule chain. The output is
 * stable for a given input set, so tests can pin it deterministically.
 *
 * Rule cascade (first match wins):
 *   1. Overdue tasks  → warning, "priorities past deadline"
 *   2. Journal gap ≥ 3 days → suggestion, "reflect today"
 *   3. High weekly completion → praise, "consistency is paying off"
 *   4. One book nearly finished → milestone, "almost done with Title"
 *   5. Fallback → suggestion, "one small step is enough"
 *
 * Each rule is non-fatal if its underlying data is empty — it just
 * skips. The fallback guarantees a centered, forward-looking line in
 * every state. The CTA always points to a route the user can reach.
 */

export type InsightDomain =
  | "tasks"
  | "journal"
  | "reading"
  | "consistency";

export type InsightTone = "praise" | "warning" | "milestone" | "suggestion";

export interface InsightAction {
  label: string;
  href: string;
}

export interface Insight {
  id: string;
  domain: InsightDomain;
  tone: InsightTone;
  headline: string;
  reason: string;
  cta: InsightAction;
  /** Optional secondary caption that explains provenance ("Based on…"). */
  provenance?: string;
}

export interface InsightContext {
  tasks: Task[];
  journalToday: JournalEntry | undefined;
  journalRecent: JournalEntry[];
  books: Book[];
  /** Today's date, injected so tests can fix time. */
  today?: Date;
}

function diffDays(earlier: Date, later: Date): number {
  const ms = later.getTime() - earlier.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24));
}

function isOverdue(task: Task, now: Date): boolean {
  if (task.status === "completed" || task.status === "archived") return false;
  if (!task.deadline) return false;
  return new Date(task.deadline).getTime() < now.getTime();
}

function completedThisWeek(tasks: Task[], now: Date): number {
  const sevenDaysAgo = now.getTime() - 7 * 24 * 60 * 60 * 1000;
  return tasks.filter((task) => {
    if (task.status !== "completed") return false;
    if (!task.completed_at) return false;
    return new Date(task.completed_at).getTime() >= sevenDaysAgo;
  }).length;
}

function findLastJournalDate(entries: JournalEntry[]): Date | null {
  let latest: Date | null = null;
  for (const entry of entries) {
    if (!entry.content.trim()) continue;
    if (!entry.created_at && !entry.updated_at) continue;
    const candidate = new Date(entry.updated_at ?? entry.created_at ?? 0);
    if (Number.isNaN(candidate.getTime())) continue;
    if (!latest || candidate > latest) latest = candidate;
  }
  return latest;
}

function journalStreakDays(
  journalToday: JournalEntry | undefined,
  journalRecent: JournalEntry[],
  now: Date,
): number {
  const days = new Set([...journalRecent, ...(journalToday ? [journalToday] : [])]
    .filter((entry) => entry.content.trim().length > 0)
    .map((entry) => entry.entry_date));
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const key = () => `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`;
  if (!days.has(key())) cursor.setDate(cursor.getDate() - 1);
  let count = 0;
  while (days.has(key())) { count += 1; cursor.setDate(cursor.getDate() - 1); }
  return count;
}

export function deriveInsight(context: InsightContext): Insight {
  const now = context.today ?? new Date();
  const overdueTasks = context.tasks.filter((task) => isOverdue(task, now));
  if (overdueTasks.length > 0) {
    const count = overdueTasks.length;
    return {
      id: "insight.overdue",
      domain: "tasks",
      tone: "warning",
      headline:
        count === 1
          ? "1 priority is past its deadline."
          : `${count} priorities are past their deadline.`,
      reason:
        "The longer they sit, the more they distort the rest of your week. Triage them now and pick which one truly matters.",
      cta: { label: "Triage now", href: "/tasks" },
      provenance: "Based on the tasks on your plate right now.",
    };
  }

  // Journal gap (uses both today and recent — today falls back to recent).
  const lastJournal = context.journalToday?.content.trim()
    ? new Date(
        context.journalToday.updated_at ?? context.journalToday.created_at ?? now,
      )
    : findLastJournalDate(context.journalRecent);

  if (lastJournal) {
    const gap = diffDays(lastJournal, now);
    if (gap >= 3) {
      return {
        id: "insight.journal-gap",
        domain: "journal",
        tone: "suggestion",
        headline:
          gap === 1
            ? "It's been a day since you last reflected."
            : `It's been ${gap} days since you last reflected.`,
        reason:
          "Two sentences today would re-anchor you more than a perfect draft later. Small reflections compound.",
        cta: { label: "Write a quick reflection", href: "/journal" },
        provenance: "Based on your reflection history.",
      };
    }
  } else {
    // No journal entry at all — invite the first one.
    return {
      id: "insight.journal-first",
      domain: "journal",
      tone: "suggestion",
      headline: "You haven't started a reflection yet.",
      reason:
        "A single sentence is enough. The point isn't the writing — it's the moment of taking stock.",
      cta: { label: "Write your first reflection", href: "/journal" },
      provenance: "Based on the absence of a journal entry.",
    };
  }

  const completed = completedThisWeek(context.tasks, now);
  if (completed >= 3) {
    return {
      id: "insight.velocity",
      domain: "consistency",
      tone: "praise",
      headline:
        completed === 1
          ? "1 priority this week. Keep going."
          : `${completed} priorities this week. That's real momentum.`,
      reason:
        "Consistency compounds faster than perfection. The bar you cleared keeps re-asserting itself.",
      cta: { label: "Reflect on the week", href: "/journal" },
      provenance: "Based on your completed priorities this week.",
    };
  }

  const finishingBooks = context.books
    .filter((book) => book.status === "currently_reading")
    .filter((book) => {
      if (!book.total_pages || book.total_pages === 0) return false;
      const pct = Math.round((book.current_page / book.total_pages) * 100);
      return pct >= 80;
    })
    .sort(
      (a, b) =>
        (b.last_opened_at ? new Date(b.last_opened_at).getTime() : 0) -
        (a.last_opened_at ? new Date(a.last_opened_at).getTime() : 0),
    );

  if (finishingBooks.length > 0) {
    const book = finishingBooks[0]!;
    const pagesLeft = Math.max(0, book.total_pages - book.current_page);
    return {
      id: "insight.reading-milestone",
      domain: "reading",
      tone: "milestone",
      headline:
        pagesLeft === 0
          ? `Finish ${book.title} — you're on the last page.`
          : `You're ${pagesLeft} pages away from finishing ${book.title}.`,
      reason:
        "Reading finishes themselves build the habit. A short sit-down with this book today would do it.",
      cta: { label: "Open the book", href: "/reading" },
      provenance: "Based on the books you're currently reading.",
    };
  }

  const streak = journalStreakDays(
    context.journalToday,
    context.journalRecent,
    now,
  );
  if (streak >= 7) {
    return {
      id: "insight.streak",
      domain: "consistency",
      tone: "praise",
      headline: `${streak} days of reflection in a row.`,
      reason:
        "Long streaks don't happen by accident. Even two sentences today would extend the run.",
      cta: { label: "Continue the streak", href: "/journal" },
      provenance: `Based on ${streak} consecutive days of journal entries.`,
    };
  }

  return {
    id: "insight.fallback",
    domain: "consistency",
    tone: "suggestion",
    headline: "One small step right now is worth a perfect plan later.",
    reason:
      "Pick the single thing that would make today feel finished. Then do that one thing.",
    cta: { label: "Pick one priority", href: "/tasks" },
    provenance: "A general suggestion, not an AI-generated assessment.",
  };
}
