"use client";

import { OroviOrb } from "@/components/ui/orovi-orb";
import type { AiHome } from "@/lib/ai/home-suggestions";
import { cn } from "@/lib/utils/cn";

/**
 * Top-of-hero block on `/ai` — combines the `<OroviOrb>` with a
 * calm salutation, the user's name, and the date. The orb is the
 * visual identity; the type is the greeting.
 *
 * The orb's state is always `dormant` at this level; the local
 * composer flips it to `listening` / `thinking` based on the
 * user's actual activity.
 */
export interface AiOrbGreetingProps {
  displayName: string | null;
  greeting: AiHome["greeting"];
  className?: string;
}

export function AiOrbGreeting({ displayName, greeting, className }: AiOrbGreetingProps) {
  return (
    <header
      data-testid="ai-orb-greeting"
      className={cn(
        "relative flex flex-col gap-6 rounded-3xl border border-border/40 bg-card/60 p-7 surface-premium-glow",
        "sm:flex-row sm:items-center sm:justify-between sm:gap-10",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-56 bg-aurora opacity-70 motion-safe:animate-orovi-drift"
      />
      <div className="relative z-10 flex items-start gap-5">
        <OroviOrb state="dormant" size={64} />
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
            Orovi
          </p>
          <h1
            data-testid="ai-greeting-headline"
            className="text-balance text-3xl font-semibold leading-tight tracking-tight text-foreground sm:text-4xl"
          >
            {greeting.salutation}
            {displayName ? `, ${displayName}.` : "."}
          </h1>
          <p className="max-w-prose text-sm text-muted-foreground sm:text-base">
            Three thinking surfaces before you: a quiet insight, the priorities
            that need a tap, and the questions that have been waiting.
          </p>
        </div>
      </div>
      <div className="relative z-10 hidden text-[11px] uppercase tracking-[0.22em] text-muted-foreground sm:block">
        <p>Quiet today</p>
        <p className="text-foreground">Speak or type below</p>
      </div>
    </header>
  );
}
