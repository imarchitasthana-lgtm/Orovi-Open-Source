"use client";

import type { GoalStatus } from "@/lib/goals";
import { GOAL_STATUS_LABEL } from "@/lib/goals";

import { Badge, type BadgeProps } from "@/components/ui/badge";

/**
 * Orovi `<GoalStatusBadge>` — semantic badge for goal lifecycle states.
 *
 * Reuses the canonical `<Badge>` primitive so the variant matrix
 * stays in lock-step with the design-system docs. The visible label
 * matches the lifecycles documented in `lib/goals/types.ts`.
 */

const VARIANT_BY_STATUS: Record<GoalStatus, NonNullable<BadgeProps["variant"]>> = {
  active: "default",
  paused: "outline",
  completed: "success",
  archived: "secondary",
};

export interface GoalStatusBadgeProps {
  status: GoalStatus;
  className?: string;
}

export function GoalStatusBadge({ status, className }: GoalStatusBadgeProps) {
  return (
    <Badge variant={VARIANT_BY_STATUS[status]} className={className}>
      {GOAL_STATUS_LABEL[status]}
    </Badge>
  );
}
