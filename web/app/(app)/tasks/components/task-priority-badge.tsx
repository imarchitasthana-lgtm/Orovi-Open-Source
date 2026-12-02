"use client";

import { Badge } from "@/components/ui/badge";
import type { TaskPriority } from "@/lib/api/tasks";

const priorityLabels: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

const priorityVariants: Record<TaskPriority, "default" | "secondary" | "success" | "warning" | "destructive" | "outline"> = {
  low: "secondary",
  medium: "warning",
  high: "destructive",
};

export interface TaskPriorityBadgeProps {
  priority: TaskPriority;
}

export function TaskPriorityBadge({ priority }: TaskPriorityBadgeProps) {
  return <Badge variant={priorityVariants[priority]}>{priorityLabels[priority]}</Badge>;
}
