"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import { Stack } from "@/components/layout/stack";

/**
 * `<StepFrame>` — shared shell for every onboarding step.
 *
 * Renders an immersive centered card with consistent padding,
 * typography rhythm, and motion contract. Each step passes its
 * hero / body / footer via the matching slot. Step components
 * should NOT duplicate the card chrome; if they need different
 * padding, change `density` instead of composing on top.
 *
 * Motion contract:
 *   - Eyebrow + title + subtitle fade-and-slide upward in staggered
 *     cadence (220ms total runtime).
 *   - Body content fades up next.
 *   - Footer fades up last.
 *   - All fades gated behind `motion-safe:`. Reduced motion users
 *     see no animation.
 */

export type StepFrameDensity = "wide" | "standard" | "compact";

export interface StepFrameProps {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  density?: StepFrameDensity;
  className?: string;
}

const densityClass: Record<StepFrameDensity, string> = {
  wide: "max-w-2xl",
  standard: "max-w-xl",
  compact: "max-w-md",
};

const paddingClass: Record<StepFrameDensity, string> = {
  wide: "px-8 py-10 sm:px-12 sm:py-14",
  standard: "px-6 py-8 sm:px-10 sm:py-12",
  compact: "px-5 py-6 sm:px-7 sm:py-8",
};

const eyebrowClass =
  "motion-safe:animate-slide-up motion-safe:[animation-delay:40ms]";
const titleClass =
  "motion-safe:animate-slide-up motion-safe:[animation-delay:80ms]";
const subtitleClass =
  "motion-safe:animate-slide-up motion-safe:[animation-delay:140ms]";
const bodyClass =
  "motion-safe:animate-slide-up motion-safe:[animation-delay:200ms]";
const footerClass =
  "motion-safe:animate-slide-up motion-safe:[animation-delay:260ms]";

export function StepFrame({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
  density = "standard",
  className,
}: StepFrameProps) {
  return (
    <section
      role="group"
      aria-label="Onboarding step"
      className={cn(
        "relative w-full",
        densityClass[density],
        className,
      )}
    >
      <div
        className={cn(
          "surface-premium rounded-2xl ring-premium",
          paddingClass[density],
        )}
      >
        <Stack gap="xl">
          <header className="space-y-3">
            {eyebrow ? (
              <p
                className={cn(
                  "text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground",
                  eyebrowClass,
                )}
              >
                {eyebrow}
              </p>
            ) : null}
            <h1
              className={cn(
                "font-sans text-3xl font-medium tracking-tight text-foreground sm:text-4xl",
                titleClass,
              )}
            >
              {title}
            </h1>
            {subtitle ? (
              <p
                className={cn(
                  "max-w-prose text-base text-muted-foreground sm:text-lg",
                  subtitleClass,
                )}
              >
                {subtitle}
              </p>
            ) : null}
          </header>
          {children ? <div className={bodyClass}>{children}</div> : null}
          {footer ? <div className={footerClass}>{footer}</div> : null}
        </Stack>
      </div>
    </section>
  );
}
