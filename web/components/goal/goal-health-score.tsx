"use client";

import { Activity, TrendingDown, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { GoalHealth, HealthBand } from "@/lib/goals";

import { Badge, type BadgeProps } from "@/components/ui/badge";

/**
 * Orovi `<GoalHealthBadge>` + `<GoalHealthScore>`.
 *
 * The health score is the unique AI signal only goals get — it
 * summarises "is this destination still moving?" into a 0–100
 * number the user can act on.
 *
 *   - `<GoalHealthBadge>` — compact Pill. Used in lists + cards.
 *   - `<GoalHealthScore>` — full ring with drivers. Used in the
 *     workspace hero.
 *
 * Mapping: score → band → semantic color. The band drive both the
 * text copy and the colour, never colour alone.
 */

const BAND_VARIANT: Record<HealthBand, NonNullable<BadgeProps["variant"]>> = {
  thriving: "success",
  steady: "default",
  drifting: "warning",
  stalled: "destructive",
};

const BAND_LABEL: Record<HealthBand, string> = {
  thriving: "Thriving",
  steady: "Steady",
  drifting: "Drifting",
  stalled: "Stalled",
};

const BAND_ICON: Record<HealthBand, LucideIcon> = {
  thriving: TrendingUp,
  steady: Activity,
  drifting: TrendingDown,
  stalled: TrendingDown,
};

export interface GoalHealthBadgeProps {
  health: GoalHealth;
  className?: string;
}

export function GoalHealthBadge({ health, className }: GoalHealthBadgeProps) {
  const Icon = BAND_ICON[health.band];
  return (
    <Badge variant={BAND_VARIANT[health.band]} className={cn("gap-1", className)}>
      <Icon aria-hidden="true" className="h-3 w-3" />
      <span>{BAND_LABEL[health.band]}</span>
      <span aria-hidden="true" className="text-[10px] opacity-70">
        {health.score}
      </span>
    </Badge>
  );
}

export interface GoalHealthScoreProps {
  health: GoalHealth;
  goalTitle: string;
  className?: string;
}

export function GoalHealthScore({ health, goalTitle, className }: GoalHealthScoreProps) {
  const Icon = BAND_ICON[health.band];
  const ringStroke = 8;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const dash = (health.score / 100) * circumference;
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3",
        className,
      )}
      aria-label={`Health score for ${goalTitle}: ${BAND_LABEL[health.band]} (${health.score} of 100)`}
    >
      <div className="flex items-center gap-5">
        <svg
          width="120"
          height="120"
          viewBox="0 0 120 120"
          role="img"
          aria-labelledby={`health-${goalTitle}`}
        >
          <title id={`health-${goalTitle}`}>
            {BAND_LABEL[health.band]} · {health.score} of 100
          </title>
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            className="stroke-muted"
            strokeWidth={ringStroke}
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            className={cn(
              "transition-[stroke-dashoffset] duration-700 ease-out",
              health.band === "thriving" && "stroke-success",
              health.band === "steady" && "stroke-primary",
              health.band === "drifting" && "stroke-warning",
              health.band === "stalled" && "stroke-destructive",
            )}
            strokeWidth={ringStroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
            transform="rotate(-90 60 60)"
          />
          <text
            x="60"
            y="58"
            textAnchor="middle"
            className="fill-foreground"
            style={{ fontSize: "26px", fontWeight: 700 }}
          >
            {health.score}
          </text>
          <text
            x="60"
            y="76"
            textAnchor="middle"
            className="fill-muted-foreground"
            style={{ fontSize: "10px", letterSpacing: "0.12em", textTransform: "uppercase" }}
          >
            health
          </text>
        </svg>
        <div className="flex flex-col gap-1">
          <GoalHealthBadge health={health} />
          <p className="text-sm text-muted-foreground">{BAND_LABEL[health.band]}</p>
        </div>
      </div>
      {health.drivers.length > 0 ? (
        <ul className="flex flex-col gap-1 text-sm text-foreground" role="list">
          {health.drivers.map((driver) => (
            <li key={driver} className="flex items-start gap-2">
              <Icon aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 text-muted-foreground" />
              <span>{driver}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
