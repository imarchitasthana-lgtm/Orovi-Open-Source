"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatDateLong } from "@/lib/utils/date";

/**
 * `<DashboardGreeting>` — premium hero header for `/dashboard`.
 *
 * Composition:
 *   - left column: eyebrow + greeting headline + derived subtitle
 *   - right column: streak chip + primary CTA ("Reality check")
 *
 * The "time-of-day line" is computed from the local clock (no
 * external data). The supporting subtitle is derived from the live
 * task counts so the greeting feels concrete — not just "Good
 * morning" every morning. Subtitle copy is tail-free so a long day
 * doesn't tilt the layout.
 *
 * Respects `prefers-reduced-motion`: the breathing animation is
 * already CSS-gated, so no JS gate is required here.
 */
export interface DashboardGreetingProps {
  /** `principal.display_name` for the typed user; null for anon. */
  name?: string | null;
  /** Number of priorities currently overdue. Drives subtitle copy. */
  overdueCount?: number;
  /** Number of priorities pending/in-progress (excludes overdue). */
  pendingCount?: number;
}

function partOfTheDay(date: Date): { line: string; suffix: string } {
  const hour = date.getHours();
  if (hour < 5) return { line: "Burning the midnight oil", suffix: "." };
  if (hour < 12) return { line: "Good morning", suffix: "." };
  if (hour < 17) return { line: "Good afternoon", suffix: "." };
  if (hour < 22) return { line: "Good evening", suffix: "." };
  return { line: "Late evening", suffix: "." };
}

function subtitleFor(
  overdueCount: number | undefined,
  pendingCount: number | undefined,
  date: Date,
): string {
  if ((overdueCount ?? 0) > 0) {
    const n = overdueCount ?? 0;
    return `${n} ${n === 1 ? "priority needs" : "priorities need"} your attention today. ${formatDateLong(date)}.`;
  }
  if ((pendingCount ?? 0) > 0) {
    const n = pendingCount ?? 0;
    return `${n === 1 ? "One priority" : `${n} priorities`} queued for today. ${formatDateLong(date)}.`;
  }
  return `Your day is clear. One small step would set the tone. ${formatDateLong(date)}.`;
}

export function DashboardGreeting({ name, overdueCount, pendingCount }: DashboardGreetingProps) {
  const today = new Date();
  const part = partOfTheDay(today);
  const subtitle = subtitleFor(overdueCount, pendingCount, today);

  return (
    <header
      data-testid="dashboard-greeting"
      className="border-border/40 relative flex flex-col gap-6 border-b pb-7 sm:flex-row sm:items-end sm:justify-between"
    >
      {/* Atmospheric wash — calm top-of-page ambience without a strong gradient. */}
      <div
        aria-hidden="true"
        className="bg-atmosphere-warm pointer-events-none absolute inset-x-0 -top-6 -z-10 h-48 opacity-70 motion-safe:animate-breathe"
      />
      <div className="relative max-w-prose space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
          Mission control
        </p>
        <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl">
          {part.line}
          {name ? `, ${name}` : ""}
          <span className="text-primary">{part.suffix}</span>
        </h1>
        <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">
          {subtitle}
        </p>
      </div>

      <div className="relative flex items-center gap-3 self-end sm:self-auto">
        <Button
          asChild
          size="default"
          iconLabel="Open reality check"
          className="motion-safe:hover:-translate-y-0.5 motion-reduce:transform-none"
        >
          <Link href="/inbox/briefing">Reality check</Link>
        </Button>
      </div>
    </header>
  );
}
