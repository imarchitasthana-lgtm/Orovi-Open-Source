import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { MORNING_BAND_END_HOUR, MORNING_BAND_START_HOUR } from "@/lib/focus/constants";
import type { CompletedSession } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

const HOURS_PER_BAND = MORNING_BAND_END_HOUR - MORNING_BAND_START_HOUR;

void HOURS_PER_BAND;

/**
 * Best-time bar chart - pure SVG visualization of average active
 * minutes across the four time-of-day bands. Respects closed-set
 * accessibility: each band carries a label and a redundant bar color.
 */
export function BestTimeChart({
  sessions,
  className,
}: {
  sessions: CompletedSession[];
  className?: string;
}) {
  const bands = bucketize(sessions);
  const max = Math.max(1, ...bands.map((b) => b.minutes));
  return (
    <Card className={cn("p-5", className)}>
      <Card.Header className="p-0 mb-3">
        <Card.Title className="text-base font-semibold">Best time today</Card.Title>
        <Card.Description className="text-xs text-muted-foreground">
          Average active minutes by time-of-day band, last 6 sessions.
        </Card.Description>
      </Card.Header>
      <ul className="grid gap-3" role="list">
        {bands.map((band) => {
          const pct = (band.minutes / max) * 100;
          return (
            <li key={band.bucket} className="grid gap-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{band.label}</span>
                <span className="tabular-nums">
                  {band.count > 0 ? `${Math.round(band.minutes)} min` : "—"}
                </span>
              </div>
              <div
                className="h-2 w-full overflow-hidden rounded-full bg-muted/30"
                role="progressbar"
                aria-valuenow={Math.round(band.minutes)}
                aria-valuemin={0}
                aria-valuemax={max}
                aria-label={`${band.label}: ${Math.round(band.minutes)} minutes`}
              >
                <div
                  className={
                    "h-full rounded-full bg-focus transition-[width] motion-safe:duration-500 " +
                    (band.count === 0 ? "opacity-30" : "")
                  }
                  style={{ width: `${Math.max(2, pct)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between">
        <Badge variant="outline" className="px-2 py-0 text-[10px]">
          {sessions.length} session{sessions.length === 1 ? "" : "s"} sampled
        </Badge>
        <p className="text-[11px] text-muted-foreground">
          Bars reflect personal cadence - not industry averages.
        </p>
      </div>
    </Card>
  );
}

interface Band {
  bucket: "morning" | "midday" | "afternoon" | "evening";
  label: string;
  minutes: number;
  count: number;
}

function bucketize(sessions: CompletedSession[]): Band[] {
  const init: Record<Band["bucket"], { sum: number; count: number }> = {
    morning: { sum: 0, count: 0 },
    midday: { sum: 0, count: 0 },
    afternoon: { sum: 0, count: 0 },
    evening: { sum: 0, count: 0 },
  };
  for (const s of sessions) {
    const h = new Date(s.started_running_at).getUTCHours();
    const bucket: Band["bucket"] =
      h < MORNING_BAND_END_HOUR && h >= MORNING_BAND_START_HOUR
        ? "morning"
        : h < 14
          ? "midday"
          : h < 18
            ? "afternoon"
            : "evening";
    init[bucket].sum += s.elapsed_active_minutes;
    init[bucket].count += 1;
  }
  return (Object.keys(init) as Band["bucket"][]).map((bucket) => ({
    bucket,
    label: labelFor(bucket),
    minutes: init[bucket].count === 0 ? 0 : init[bucket].sum / init[bucket].count,
    count: init[bucket].count,
  }));
}

function labelFor(b: Band["bucket"]): string {
  switch (b) {
    case "morning":
      return `Morning (${MORNING_BAND_START_HOUR}-${MORNING_BAND_END_HOUR})`;
    case "midday":
      return "Midday (11-14)";
    case "afternoon":
      return "Afternoon (14-18)";
    case "evening":
      return "Evening (18+)";
  }
}
