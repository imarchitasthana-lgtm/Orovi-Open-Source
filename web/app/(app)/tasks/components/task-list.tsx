"use client";

import type { ReactNode } from "react";
import { ListTodo } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SkeletonList } from "@/components/ui/loading-states";
import type { Task } from "@/lib/api/tasks";

import { WidgetError } from "@/components/ui/widget-error";

import { TaskListItem } from "./task-list-item";

export interface TaskListProps {
  tasks: Task[] | undefined;
  isLoading: boolean;
  error: Error | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  /**
   * Optional row renderer. The returned node MUST be a `<li>` (or a
   * component that renders one) so the surrounding `<ul>` stays valid
   * HTML. The default body renders `<TaskListItem task={task} />`,
   * which already produces an `<li>` — opt in only when you need to
   * pass extra props (`focusReason`, badges, etc.). The caller is
   * responsible for applying the React `key`; TaskList does not wrap
   * the returned node in an additional `<li>` boundary.
   */
  renderItem?: (task: Task) => ReactNode;
}

export function TaskList({
  tasks,
  isLoading,
  error,
  onRetry,
  emptyTitle = "No tasks yet",
  emptyDescription = "Create your first task to start making progress.",
  renderItem,
}: TaskListProps) {
  if (isLoading) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <SkeletonList rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-border bg-card p-4">
        <WidgetError title="Couldn't load tasks" message={error.message} onRetry={onRetry} />
      </div>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
      <EmptyState
        icon={ListTodo}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button asChild>
            <Link href="/tasks/new">Add task</Link>
          </Button>
        }
      />
    );
  }

  return (
    <ul className="space-y-2" aria-label="Tasks">
      {tasks.map((task) =>
        renderItem ? renderItem(task) : <TaskListItem key={task.id} task={task} />,
      )}
    </ul>
  );
}
