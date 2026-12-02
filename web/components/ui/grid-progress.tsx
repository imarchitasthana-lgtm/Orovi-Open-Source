import { Sparkline } from "@/components/ui/sparkline";
import { cn } from "@/lib/utils/cn";

/**
 * `<GridProgress>` — premium horizontal progress bar.
 *
 * Intentionally quieter than `<HeroStat>`: a single brand-gradient
 * fill with a soft drop-shadow and an optional ETA marker indicating
 * the projected completion point derived from current velocity.
 *
 * Use for the `Active Areas` rows where the user wants a calm
 * horizontal sweep of progress without the atmosphere wash that
 * already lives on the surrounding card.
 */
export interface GridProgressProps {
  /** 0..100 — clamped on render. */
  value: number;
  /** Optional filled percentage to render as a forecast marker. */
  forecast?: number;
  /** Short string rendered to the right of the bar (e.g. ETA). */
  trailing?: string;
  /** Optional sparkline drawn across the bar; rare use, off by default. */
  trendline?: ReadonlyArray<number>;
  className?: string;
}

export function GridProgress({
  value,
  forecast,
  trailing,
  trendline,
  className,
}: GridProgressProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const clampedForecast =
    forecast === undefined ? undefined : Math.max(0, Math.min(100, forecast));

  return (
    <div className={cn("relative w-full", className)}>
      <div
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progress: ${Math.round(clamped)}%${trailing ? `. ${trailing}` : ""}`}
        className="relative h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[linear-gradient(90deg,hsl(var(--primary)),hsl(var(--ambient-violet)))] shadow-[0_0_18px_-2px_hsl(var(--primary)/0.6)] motion-safe:transition-[width] motion-safe:duration-700 motion-safe:ease-out"
          style={{ width: `${clamped}%` }}
        />
        {clampedForecast !== undefined ? (
          <span
            aria-hidden="true"
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2"
            style={{ left: `${clampedForecast}%` }}
          >
            <span className="block h-3 w-[2px] rounded-full bg-foreground/40 motion-safe:animate-pulse" />
          </span>
        ) : null}
      </div>
      {trendline && trendline.length >= 2 ? (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 opacity-60">
          <Sparkline
            data={trendline}
            tone="cool"
            filled={false}
            strokeClassName="text-primary/40"
            height={20}
            width={140}
          />
        </div>
      ) : null}
      {trailing ? (
        <p className="mt-1.5 text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          {trailing}
        </p>
      ) : null}
    </div>
  );
}
