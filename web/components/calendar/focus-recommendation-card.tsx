"use client";

import Link from "next/link";
import { ArrowRight, Sparkle } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { FocusRecommendation } from "@/lib/calendar";
import { formatDate, formatTime } from "@/lib/utils/date";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

/**
 * Orovi `<FocusRecommendationCard>` — the single forward-moving
 * "what should I do right now?" answer. The card always renders
 * a deep-link to `/calendar/focus`, never a placeholder.
 */

export interface FocusRecommendationCardProps {
  recommendation: FocusRecommendation;
  className?: string;
}

export function FocusRecommendationCard({
  recommendation,
  className,
}: FocusRecommendationCardProps) {
  const day = formatDate(recommendation.next_focus_block_start);
  const startTime = formatTime(recommendation.next_focus_block_start);
  const endTime = formatTime(recommendation.next_focus_block_end);
  return (
    <Card
      variant="panel"
      className={cn(
        "motion-safe:animate-fade-in",
        className,
      )}
    >
      <CardHeader className="pb-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
          <Sparkle aria-hidden="true" className="h-3.5 w-3.5" />
          Next focus block
        </div>
        <CardTitle className="text-xl">
          {startTime} → {endTime} · {day}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          {recommendation.context}
        </p>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className="bg-transparent text-[10px]">
            {recommendation.duration_minutes} min · recommended
          </Badge>
          <Button asChild size="sm">
            <Link href={recommendation.cta_href}>
              {recommendation.cta_label}
              <ArrowRight aria-hidden="true" className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
