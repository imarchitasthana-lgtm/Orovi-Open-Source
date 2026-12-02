"use client";

import { Badge } from "@/components/ui/badge";
import type { TaskStatus } from "@/lib/api/tasks";

const statusLabels: Record<TaskStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  archived: "Archived",
};

const statusVariants: Record<TaskStatus, "default" | "secondary" | "success" | "warning" | "destructive" | "outline"> = {
  pending: "secondary",
  in_progress: "warning",
  completed: "success",
  archived: "outline",
};

export interface TaskStatusBadgeProps {
  status: TaskStatus;
}

export function TaskStatusBadge({ status }: TaskStatusBadgeProps) {
  return <Badge variant={statusVariants[status]}>{statusLabels[status]}</Badge>;
}
