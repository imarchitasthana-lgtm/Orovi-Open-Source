"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkle } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { ReflectionPrompt } from "@/lib/journal";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Orovi `<ReflectionPromptCard>` — surfaces a single forward-moving
 * reflection prompt.
 *
 * Used on the journal dashboard (primary placement), on the
 * memory-bank page header, and inside the empty state when the
 * user has zero entries. Always points to the writing surface.
 *
 * Accessibility: the card is a `<Link>` wrapper around the prompt,
 * so keyboard users can Tab into it. The cadence chip + icon are
 * decorative with `aria-hidden`.
 */

export interface ReflectionPromptCardProps {
  prompt: ReflectionPrompt;
  /** Optional eyebrow above the headline. */
  eyebrow?: string;
  /** Cosmetic surface variant. */
  variant?: "panel" | "panel-elevated";
  className?: string;
}

export function ReflectionPromptCard({
  prompt,
  eyebrow,
  variant = "panel",
  className,
}: ReflectionPromptCardProps) {
  const href = prompt.ctaHref ?? "/journal/today";
  return (
    <Card
      variant={variant}
      className={cn(
        "group relative overflow-hidden transition-all duration-200 ease-out",
        "hover:border-primary/30 hover:shadow-elevation2",
        className,
      )}
    >
      <CardContent className="flex flex-col gap-3 p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <Sparkle aria-hidden="true" className="h-3.5 w-3.5" />
          {eyebrow ?? "Reflection prompt"}
          <Badge variant="outline" className="ml-1 bg-transparent text-[10px] capitalize">
            {prompt.cadence}
          </Badge>
        </div>
        <Link
          href={href}
          className="group inline-flex flex-col gap-2 text-foreground"
        >
          <h2 className="text-xl font-semibold tracking-tight text-foreground">
            {prompt.headline}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {prompt.body}
          </p>
          <span
            aria-hidden="true"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary transition-transform duration-200 ease-out motion-safe:group-hover:translate-x-0.5"
          >
            Write about this
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </Link>
      </CardContent>
    </Card>
  );
}
