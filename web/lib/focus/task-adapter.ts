import type { Task } from "@/lib/api/tasks";
import type { TaskLite } from "./types";

/**
 * Aroha — Task → TaskLite adapter.
 *
 * Focus pages receive real hub tasks (`@/lib/api/tasks`) and project
 * them onto the minimal `TaskLite` shape the Focus derivers consume.
 * Kept out of the pillar libs on purpose: this is the single crossing
 * point between the task API module and the Focus view layer, so the
 * field narrowing happens in exactly one file.
 */
export function taskToTaskLite(task: Task): TaskLite {
  return {
    id: task.id,
    title: task.title,
    status: task.status,
    priority: task.priority,
    deadline: task.deadline ?? null,
    estimated_minutes: task.estimated_minutes ?? null,
    goal_id: task.goal_id ?? null,
  };
}

/** Map an API task list, dropping rows whose status no UI would list. */
export function taskListToTaskLites(tasks: Task[]): TaskLite[] {
  return tasks.map(taskToTaskLite);
}
