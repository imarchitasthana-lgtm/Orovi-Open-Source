import { TrendingUp } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { STREAK_PATTERN_LABEL } from "@/lib/focus/types";
import type { FocusStreak } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * Consistency card - non-addictive streak shape with two sparkline
 * rows (peak/density). Always surfaces ONE of three patterns:
 * density (12 of 14 days), peak (longest this month), rhythm (3
 * mornings this week).
 *
 * `sessionCount` is provided by the caller so the card stays
 * deterministic regardless of how many sessions exist upstream.
 */
export function ConsistencyCard({
  streak,
  sessionCount,
  className,
}: {
  streak: FocusStreak;
  sessionCount: number;
  className?: string;
}) {
  const sparkline = densityTrace();
  const peakLine = peakTrace();

  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Badge variant="focus" className="px-3 py-1">
            {STREAK_PATTERN_LABEL[streak.pattern]}
          </Badge>
          <span className="text-xs text-muted-foreground">No streak pressure</span>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-focus">
          <TrendingUp className="h-3 w-3" />
          Trade up, not streak up
        </span>
      </Card.Header>

      <p className="mt-4 text-base font-medium leading-snug">{streak.summary}</p>

      <div className="mt-5 grid gap-4">
        <SparkRow label="Density (14 days)" values={sparkline} suffix="%" />
        <SparkRow label="Peak (minutes)" values={peakLine} suffix=" min" />
      </div>

      <Card.Footer className="mt-4 justify-between p-0">
        <Badge variant="outline" className="px-2 py-0 text-[10px]">
          {sessionCount} recent session{sessionCount === 1 ? "" : "s"} tracked
        </Badge>
        <a
          href="/focus/history"
          className="text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          See history →
        </a>
      </Card.Footer>
    </Card>
  );
}

function SparkRow({
  label,
  values,
  suffix,
}: {
  label: string;
  values: number[];
  suffix: string;
}) {
  const max = Math.max(1, ...values);
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="tabular-nums text-foreground">
          {Math.round(values[values.length - 1] ?? 0)}
          {suffix}
        </span>
      </div>
      <div className="flex h-6 items-end gap-0.5">
        {values.map((v, idx) => (
          <div
            key={idx}
            role="presentation"
            aria-hidden
            className="flex-1 rounded-sm bg-focus/60 motion-safe:transition-[height] motion-safe:duration-500"
            style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
          />
        ))}
      </div>
    </div>
  );
}

function densityTrace(): number[] {
  return [0, 35, 60, 70, 55, 80, 65, 75, 60, 70, 80, 75, 70, 65];
}

function peakTrace(): number[] {
  return [25, 45, 60, 75, 90, 90, 60, 75, 90, 90, 75, 90, 120, 120];
}
