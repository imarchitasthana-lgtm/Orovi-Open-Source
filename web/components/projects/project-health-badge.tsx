"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";
import {
  PROJECT_HEALTH_COLOR_HINT,
  PROJECT_HEALTH_LABEL,
  type ProjectHealth,
} from "@/lib/projects";

/**
 * ProjectHealthBadge — compact band chip + numeric score.
 *
 * Always renders the band label + numeric score + (optionally) a
 * direction icon. Color is paired with text (never color-alone).
 */
export interface ProjectHealthBadgeProps {
  health: ProjectHealth;
  size?: "sm" | "md" | "lg";
  /** When true, show the dominant driver as a sub-line. */
  withReason?: boolean;
}

export function ProjectHealthBadge({
  health,
  size = "md",
  withReason = false,
}: ProjectHealthBadgeProps) {
  const tone = PROJECT_HEALTH_COLOR_HINT[health.band];
  const dim = SIZE_DIMENSIONS[size];
  const Icon =
    health.band === "healthy"
      ? ArrowUpRight
      : health.band === "at_risk"
        ? ArrowDownRight
        : Minus;

  return (
    <div className={cn("flex flex-col gap-1", dim.wrapper)}>
      <Badge
        variant={variantFor(health.band)}
        className={cn(
          "gap-1.5 px-2 py-0 uppercase tracking-[0.18em]",
          dim.badge,
        )}
      >
        <Icon aria-hidden="true" className={cn("shrink-0", dim.icon)} />
        <span className="font-semibold">{PROJECT_HEALTH_LABEL[health.band]}</span>
        <span aria-hidden="true" className="text-foreground/60">
          ·
        </span>
        <span className="tabular-nums">{health.score}</span>
      </Badge>
      {withReason ? (
        <p className={cn("leading-relaxed text-muted-foreground", dim.reason)}>
          {health.drivers[0] ?? "Nothing remarked."}
        </p>
      ) : null}
    </div>
  );
}

function variantFor(
  band: ProjectHealth["band"],
): "success" | "default" | "destructive" {
  if (band === "healthy") return "success";
  if (band === "needs_attention") return "default";
  return "destructive";
}

const ClosedToneMap = {
  celebrate: "border-emerald-300/40 bg-emerald-300/[0.06]",
  active: "border-primary/40 bg-primary/[0.06]",
  notice: "border-amber-300/40 bg-amber-300/[0.06]",
} as const;

const SIZE_DIMENSIONS: Record<
  NonNullable<ProjectHealthBadgeProps["size"]>,
  { wrapper: string; badge: string; icon: string; reason: string }
> = {
  sm: {
    wrapper: "gap-0.5",
    badge: "text-[9px]",
    icon: "h-2.5 w-2.5",
    reason: "text-[10px]",
  },
  md: {
    wrapper: "gap-1",
    badge: "text-[10px]",
    icon: "h-3 w-3",
    reason: "text-[11px]",
  },
  lg: {
    wrapper: "gap-2",
    badge: "text-[11px]",
    icon: "h-3.5 w-3.5",
    reason: "text-xs",
  },
};

// Anchor closed-set surface reachable for tests via barrel.
export const __CLOSED_TONE_MAP = ClosedToneMap;
