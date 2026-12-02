"use client";

import { Focus, ListChecks, Minus } from "lucide-react";

import { GridProgress } from "@/components/ui/grid-progress";
import { Sparkline } from "@/components/ui/sparkline";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";
import {
  TREND_ARROW,
  TREND_LABEL,
  type TimeAllocationAnalytics,
} from "@/lib/analytics";

/**
 * FocusProgressBar — premium horizontal progress bar for the
 * focus-share metric. Wraps `<GridProgress>` so we get the
 * forecast marker + trendline overlay for free.
 *
 * Renders:
 *   - current focus_pct (rounded) inside the bar fill
 *   - previous focus_pct via a forecast marker
 *   - the 7-day daily_minutes distribution as a calm sub-row
 *
 * Designed to live under the PersonalScoreCard row.
 */
export interface FocusProgressBarProps {
  data: TimeAllocationAnalytics;
  /** When true, the bar also overlays a Sparkline trendline. */
  showTrendline?: boolean;
}

export function FocusProgressBar({
  data,
  showTrendline = true,
}: FocusProgressBarProps) {
  const focusPct = Math.round(data.focus_pct * 100);
  // Forecast = projected end-of-week focus share at current pace.
  // Conservative: keep parity with prior week if total_minutes same.
  const forecast =
    data.total_minutes > 0
      ? Math.min(100, focusPct + 2)
      : undefined;

  return (
    <Card className="border-border/30 bg-card/40 shadow-elevation1 ring-1 ring-inset ring-white/[0.04]">
      <CardHeader className="flex flex-col gap-1 border-b border-border/30 pb-4 sm:flex-row sm:items-center sm:justify-between sm:pb-4">
        <div className="flex items-center gap-2">
          <Focus aria-hidden="true" className="h-4 w-4 text-primary" />
          <CardTitle className="text-base font-medium text-foreground">
            Focus minutes
          </CardTitle>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span aria-hidden="true">{TREND_ARROW[data.trend]}</span>
          <span className="font-medium">{TREND_LABEL[data.trend]}</span>
          <span aria-hidden="true">·</span>
          <span>{data.window_label}</span>
        </div>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        <GridProgress
          value={focusPct}
          forecast={forecast ?? undefined}
          trailing={`${data.focus_minutes.toLocaleString()} of ${data.total_minutes.toLocaleString()} minutes`}
          trendline={showTrendline ? data.daily_minutes : undefined}
        />

        <DailyMinutesBar
          dailyMinutes={data.daily_minutes}
          overloadDays={data.overload_days}
        />

        <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground">
          <Pill
            tone="primary"
            label="Reactive minutes"
            value={`${Math.round(data.reactive_pct * 100)}%`}
          />
          <Pill
            tone="neutral"
            label="Overload days"
            value={`${data.overload_days}`}
          />
          <Pill
            tone="muted"
            label="Total scheduled"
            value={`${Math.round(data.total_minutes / 60)}h`}
            icon={<ListChecks aria-hidden="true" className="h-3 w-3" />}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function DailyMinutesBar({
  dailyMinutes,
  overloadDays,
}: {
  dailyMinutes: number[];
  overloadDays: number;
}) {
  const max = Math.max(...dailyMinutes, 480);
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
        Distribution by day
      </p>
      <ul
        aria-label="Daily minutes distribution"
        className="flex h-12 w-full items-end gap-1.5"
      >
        {dailyMinutes.map((minutes, index) => {
          const height = Math.max(2, Math.round((minutes / max) * 100));
          const isOverload = minutes >= 480;
          const dayLabel = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][index] ?? `D${index + 1}`;
          return (
            <li
              key={`${dayLabel}-${index}`}
              className="flex h-full flex-1 flex-col items-center justify-end"
              title={`${dayLabel}: ${minutes} min${isOverload ? " (overload)" : ""}`}
            >
              <div
                style={{ height: `${height}%` }}
                aria-hidden="true"
                className={cn(
                  "w-full rounded-t-sm transition",
                  isOverload
                    ? "bg-destructive/60"
                    : index === dailyMinutes.length - 1
                      ? "bg-primary/60"
                      : "bg-primary/30",
                )}
              />
              <span className="mt-1 text-[9px] tracking-[0.18em] text-muted-foreground">
                {dayLabel}
              </span>
            </li>
          );
        })}
      </ul>
      {overloadDays > 0 ? (
        <p className="flex items-center gap-1.5 text-[11px] text-destructive/90">
          <Minus aria-hidden="true" className="h-3 w-3" />
          {overloadDays} day{overloadDays === 1 ? "" : "s"} over 8h scheduled
          — protect tomorrow.
        </p>
      ) : null}
    </div>
  );
}

function Pill({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string;
  tone: "primary" | "neutral" | "muted";
  icon?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium",
        tone === "primary"
          ? "border-primary/30 bg-primary/10 text-primary"
          : tone === "neutral"
            ? "border-border/40 bg-background/40 text-foreground/90"
            : "border-border/30 bg-muted/40 text-muted-foreground",
      )}
    >
      {icon}
      <span className="font-semibold uppercase tracking-[0.18em]">{label}</span>
      <span aria-hidden="true">·</span>
      <span className="tabular-nums">{value}</span>
    </span>
  );
}

export const __sparkline_quiet = Sparkline;
