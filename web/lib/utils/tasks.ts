import type { Task, TaskStatus } from "@/lib/api/tasks";
import { formatDate } from "@/lib/utils/date";

export type TaskSortKey = "priority" | "due_asc" | "due_desc" | "created_newest" | "title";

export interface TaskFilters {
  query: string;
  status: TaskStatus | "all" | "open";
  priority: "all" | "low" | "medium" | "high";
  sort: TaskSortKey;
}

const priorityRank: Record<"low" | "medium" | "high", number> = {
  low: 2,
  medium: 1,
  high: 0,
};

const statusRank: Record<TaskStatus, number> = {
  pending: 0,
  in_progress: 1,
  completed: 2,
  archived: 3,
};

/**
 * Build a concise metadata string for a task row.
 * Returns `null` when there is nothing to show.
 */
export function formatTaskMetadata(task: Task): string | null {
  const pieces: (string | null)[] = [
    task.progress_percent > 0 ? `${task.progress_percent}% done` : null,
    task.estimated_minutes ? `${task.estimated_minutes} min` : null,
    task.deadline ? formatDate(task.deadline) : null,
  ];
  const filtered = pieces.filter((p): p is string => typeof p === "string" && p.length > 0);
  return filtered.length > 0 ? filtered.join(" · ") : null;
}

/** Filter a task list by query, status, and priority. */
export function filterTasks(tasks: Task[], filters: TaskFilters): Task[] {
  const query = filters.query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (query.length > 0) {
      const haystack = [task.title, task.description ?? ""].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.status === "open") {
      if (task.status === "completed" || task.status === "archived") return false;
    } else if (filters.status !== "all") {
      if (task.status !== filters.status) return false;
    }

    if (filters.priority !== "all" && task.priority !== filters.priority) return false;

    return true;
  });
}

/** Sort a task list according to a stable, predictable policy. */
export function sortTasks(tasks: Task[], sort: TaskSortKey): Task[] {
  return [...tasks].sort((a, b) => {
    switch (sort) {
      case "priority": {
        const rankA = priorityRank[a.priority] ?? 3;
        const rankB = priorityRank[b.priority] ?? 3;
        if (rankA !== rankB) return rankA - rankB;
        break;
      }
      case "due_asc":
      case "due_desc": {
        const aTime = a.deadline
          ? new Date(a.deadline).getTime()
          : sort === "due_asc"
            ? Infinity
            : -Infinity;
        const bTime = b.deadline
          ? new Date(b.deadline).getTime()
          : sort === "due_asc"
            ? Infinity
            : -Infinity;
        if (aTime !== bTime) return sort === "due_asc" ? aTime - bTime : bTime - aTime;
        break;
      }
      case "created_newest": {
        const aTime = a.created_at ? new Date(a.created_at).getTime() : 0;
        const bTime = b.created_at ? new Date(b.created_at).getTime() : 0;
        if (aTime !== bTime) return bTime - aTime;
        break;
      }
      case "title":
        return a.title.localeCompare(b.title);
    }

    // Fallback tie-breakers: status, priority, title.
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    const pA = priorityRank[a.priority] ?? 3;
    const pB = priorityRank[b.priority] ?? 3;
    if (pA !== pB) return pA - pB;
    return a.title.localeCompare(b.title);
  });
}

/** Convenience helper used by the task list page. */
export function applyTaskFilters(tasks: Task[], filters: TaskFilters): Task[] {
  return sortTasks(filterTasks(tasks, filters), filters.sort);
}

/** Preserve the user's local wall time when editing a UTC deadline. */
export function toLocalDateTimeInput(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
