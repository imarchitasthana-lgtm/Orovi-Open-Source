import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

/**
 * `<EmptyHero>` — premium empty state for hero surfaces.
 *
 * Larger, calmer sibling of `<EmptyState>`. Inline SVG decoration,
 * ambient wash, and a clearer hierarchy of title + subtitle +
 * primary CTA + optional secondary. Use it for any "first time"
 * or "no data" surface where the design needs to feel intentional
 * rather than apologetic.
 *
 * Decorative gradient background only — no clickable overlay.
 */
export interface EmptyHeroProps {
  title: string;
  /** Optional eyebrow label rendered above the title. */
  eyebrow?: string;
  description?: ReactNode;
  /** Inline-SVG element rendered in the visual cap. Maximum 160px tall. */
  illustration?: ReactNode;
  /** Primary CTA. */
  action?: ReactNode;
  /** Secondary action (lower-emphasis). */
  secondary?: ReactNode;
  /**
   * Optional children rendered between the headline block and the
   * CTA row. Use it to embed rich content (e.g. suggestion grids)
   * that doesn't fit cleanly into a single `action` button.
   */
  children?: ReactNode;
  className?: string;
}

export function EmptyHero({
  title,
  eyebrow,
  description,
  illustration,
  action,
  secondary,
  children,
  className,
}: EmptyHeroProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "relative overflow-hidden rounded-3xl border border-border/40 bg-card/60",
        "surface-premium-glow",
        "px-6 py-12 sm:px-10 sm:py-14",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-56 bg-aurora opacity-70"
      />
      <div className="relative z-10 flex flex-col items-center gap-7 text-center">
        {illustration ? (
          <div
            aria-hidden="true"
            className="relative flex h-40 w-full max-w-[260px] items-center justify-center"
          >
            {illustration}
          </div>
        ) : null}

        <div className="space-y-3">
          {eyebrow ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              {eyebrow}
            </p>
          ) : null}
          <h3 className="text-balance text-2xl font-semibold leading-tight tracking-tight text-foreground sm:text-3xl">
            {title}
          </h3>
          {description ? (
            <p className="mx-auto max-w-md text-sm leading-relaxed text-muted-foreground sm:text-base">
              {description}
            </p>
          ) : null}
        </div>

        {action || secondary ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {action}
            {secondary}
          </div>
        ) : null}
      </div>

      {children ? (
        <div className="relative z-10 mt-2 flex w-full flex-col items-center">
          {children}
        </div>
      ) : null}
    </div>
  );
}

/**
 * Common inline-SVG illustrations used across empty/hero surfaces.
 * Each is decorated with the ambient-warm / -cool palette so it
 * reads as part of the visual system rather than a passive icon.
 */
export const EmptyIllustrations = {
  /** Indigo journal book. Use for journal / tasks / notes surfaces. */
  NotebookLeaf: () => (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-32 w-full text-foreground"
    >
      <defs>
        <linearGradient id="notebook-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0.85" />
          <stop offset="100%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="notebook-b" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="hsl(var(--ambient-violet))" stopOpacity="0.5" />
          <stop offset="100%" stopColor="transparent" />
        </linearGradient>
      </defs>
      <path
        d="M40 130 L120 38 L150 78 L200 28"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-50"
      />
      <rect
        x="56"
        y="56"
        width="120"
        height="80"
        rx="12"
        fill="url(#notebook-a)"
        stroke="currentColor"
        strokeOpacity="0.18"
      />
      <rect x="74" y="78" width="84" height="2" rx="1" fill="currentColor" opacity="0.6" />
      <rect x="74" y="92" width="68" height="2" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="74" y="106" width="48" height="2" rx="1" fill="currentColor" opacity="0.35" />
      <circle cx="160" cy="74" r="6" fill="url(#notebook-b)" />
    </svg>
  ),

  /** Faint constellation. Use for chat / empty inbox / search. */
  Constellation: () => (
    <svg
      viewBox="0 0 240 160"
      xmlns="http://www.w3.org/2000/svg"
      className="h-32 w-full text-foreground"
      fill="none"
    >
      <defs>
        <radialGradient id="constellation" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="hsl(var(--ambient-warm))" stopOpacity="0.45" />
          <stop offset="100%" stopColor="transparent" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="80" r="68" fill="url(#constellation)" />
      <circle cx="62" cy="56" r="3" fill="currentColor" opacity="0.35" />
      <circle cx="92" cy="36" r="2" fill="currentColor" opacity="0.5" />
      <circle cx="142" cy="44" r="2.5" fill="currentColor" opacity="0.7" />
      <circle cx="180" cy="68" r="3.5" fill="currentColor" />
      <circle cx="158" cy="110" r="2" fill="currentColor" opacity="0.55" />
      <circle cx="98" cy="124" r="2.5" fill="currentColor" opacity="0.4" />
      <circle cx="50" cy="110" r="2" fill="currentColor" opacity="0.5" />
      <path
        d="M92 36 L142 44 L180 68 L158 110 L98 124 L50 110"
        stroke="currentColor"
        strokeWidth="0.6"
        strokeOpacity="0.25"
      />
    </svg>
  ),

  /** Slow-rising bar chart. Use for statistics empty / first time. */
  RisingBars: () => (
    <svg
      viewBox="0 0 240 160"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      className="h-32 w-full text-foreground"
    >
      <defs>
        <linearGradient id="rising-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0.85" />
          <stop offset="100%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect x="48" y="98" width="22" height="42" rx="6" fill="url(#rising-bar)" />
      <rect x="80" y="86" width="22" height="54" rx="6" fill="url(#rising-bar)" />
      <rect x="112" y="72" width="22" height="68" rx="6" fill="url(#rising-bar)" />
      <rect x="144" y="58" width="22" height="82" rx="6" fill="url(#rising-bar)" />
      <rect x="176" y="40" width="22" height="100" rx="6" fill="url(#rising-bar)" />
      <path
        d="M58 92 L92 80 L122 64 L156 50 L188 32"
        stroke="hsl(var(--primary))"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  ),

  /** Soft open envelope. Use for reading / inbox. */
  ReadingStack: () => (
    <svg
      viewBox="0 0 240 160"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      className="h-32 w-full text-foreground"
    >
      <defs>
        <linearGradient id="stack-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(var(--ambient-warm))" stopOpacity="0.6" />
          <stop offset="100%" stopColor="hsl(var(--ambient-warm))" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <rect
        x="56"
        y="64"
        width="128"
        height="78"
        rx="10"
        fill="url(#stack-grad)"
        stroke="currentColor"
        strokeOpacity="0.18"
        transform="rotate(-4 120 103)"
      />
      <rect
        x="56"
        y="60"
        width="128"
        height="78"
        rx="10"
        fill="url(#stack-grad)"
        stroke="currentColor"
        strokeOpacity="0.18"
        transform="rotate(2 120 99)"
      />
      <rect
        x="56"
        y="56"
        width="128"
        height="78"
        rx="10"
        fill="hsl(var(--card))"
        stroke="currentColor"
        strokeOpacity="0.25"
      />
      <rect x="76" y="78" width="84" height="2" rx="1" fill="currentColor" opacity="0.6" />
      <rect x="76" y="92" width="64" height="2" rx="1" fill="currentColor" opacity="0.45" />
      <rect x="76" y="106" width="48" height="2" rx="1" fill="currentColor" opacity="0.35" />
    </svg>
  ),

  /** Friendly placeholder used by Chat empty state. */
  SparkPendant: () => (
    <svg
      viewBox="0 0 240 160"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      className="h-32 w-full text-foreground"
    >
      <defs>
        <radialGradient id="spark-core" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0.85" />
          <stop offset="100%" stopColor="hsl(var(--ambient-cool))" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="120" cy="80" r="56" fill="url(#spark-core)" />
      <path
        d="M40 110 L100 80 L150 110 L200 50"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.55"
      />
      <circle cx="100" cy="80" r="5" fill="hsl(var(--primary))" />
      <circle cx="150" cy="110" r="3" fill="hsl(var(--primary))" opacity="0.65" />
      <circle cx="200" cy="50" r="4" fill="hsl(var(--ambient-warm))" opacity="0.85" />
    </svg>
  ),
};

// Re-export for callers that prefer named imports.
export { Button as EmptyHeroButton };
