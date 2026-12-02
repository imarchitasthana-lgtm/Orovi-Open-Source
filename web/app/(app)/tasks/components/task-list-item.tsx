"use client";

import Link from "next/link";
import { ListChecks, Sparkles } from "lucide-react";
import { memo } from "react";

import { cn } from "@/lib/utils/cn";
import type { Task } from "@/lib/api/tasks";
import { formatTaskMetadata } from "@/lib/utils/tasks";
import { inferEnergy } from "@/lib/tasks/energy-classification";

import { Badge } from "@/components/ui/badge";
import { EnergyChip } from "@/components/task/energy-chip";

import { TaskPriorityBadge } from "./task-priority-badge";
import { TaskStatusBadge } from "./task-status-badge";

export interface TaskListItemProps {
  task: Task;
  /**
   * Optional AI-supplied reason this task was promoted to the focus
   * ladder. Rendered as a quiet annotation under the metadata line.
   * Also folds into the link's `aria-label` so screen-reader users
   * hear the rationale when they arrive on this row.
   */
  focusReason?: string | null;
}

export const TaskListItem = memo(function TaskListItem({ task, focusReason }: TaskListItemProps) {
  const metadata = formatTaskMetadata(task);
  const isCompleted = task.status === "completed";
  const energy = isCompleted ? null : inferEnergy(task);
  const subtaskTotal = task.subtasks.length;
  const subtaskDone = task.subtasks.filter((s) => s.is_completed).length;
  const hasSubtasks = subtaskTotal > 0;
  const ariaTrailer = focusReason ? `. ${focusReason}` : "";

  return (
    <li>
      <Link
        href={`/tasks/${task.id}`}
        aria-label={`${task.title}, ${task.priority} priority, ${task.status}${metadata ? `, ${metadata}` : ""}${ariaTrailer}`}
        className={cn(
          "group flex min-h-[56px] items-start gap-4 rounded-xl border border-border/60 bg-card/50 p-4 transition-all duration-150 ease-out",
          "hover:border-primary/20 hover:bg-card hover:shadow-elevation1",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          // Press feedback is a position-changing animation; gate it
          // under motion-safe so users with reduced-motion preferences
          // do not see a scale transform on :active. The colour-only
          // transitions (bg, border, shadow) above are safe to keep.
          "motion-safe:active:scale-[0.995]",
          isCompleted && "opacity-70",
        )}
      >
        <StatusDot isCompleted={isCompleted} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "truncate text-base font-medium",
                isCompleted ? "text-muted-foreground line-through" : "text-foreground",
              )}
            >
              {task.title}
            </span>
            <TaskPriorityBadge priority={task.priority} />
            {Boolean(task.blocked_by_ids?.length) && (
              <span className="text-xs text-muted-foreground">
                Blocked by {task.blocked_by_ids?.length} prerequisite(s)
              </span>
            )}
            {task.recurrence_freq !== "none" && (
              <span className="text-xs text-muted-foreground">Repeats {task.recurrence_freq}</span>
            )}
            <TaskStatusBadge status={task.status} />
            {energy ? <EnergyChip energy={energy} /> : null}
            {hasSubtasks ? (
              <Badge
                variant="outline"
                aria-label={`${subtaskDone} of ${subtaskTotal} subtasks complete`}
                className="gap-1 bg-transparent"
              >
                <ListChecks aria-hidden="true" className="h-3 w-3" />
                <span>
                  {subtaskDone}/{subtaskTotal}
                </span>
              </Badge>
            ) : null}
          </div>
          {metadata ? <p className="mt-1 text-sm text-muted-foreground">{metadata}</p> : null}
          {focusReason ? (
            <p
              data-testid="focus-reason"
              className="mt-1 inline-flex items-center gap-1 text-xs italic text-primary/90"
            >
              <Sparkles aria-hidden="true" className="h-3 w-3" />
              <span>{focusReason}</span>
            </p>
          ) : null}
          {task.description ? (
            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{task.description}</p>
          ) : null}
        </div>
      </Link>
    </li>
  );
});

function StatusDot({ isCompleted }: { isCompleted: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-offset-2 ring-offset-background transition-all duration-200",
        isCompleted
          ? "bg-success ring-success/30"
          : "bg-muted ring-muted group-hover:ring-primary/30",
      )}
    />
  );
}

TaskListItem.displayName = "TaskListItem";

// Re-export for testing — inferEnergy is internal to this component
// otherwise the test suite would need to derive EnergyClass ad hoc.
export { inferEnergy as __testableInferEnergy };
