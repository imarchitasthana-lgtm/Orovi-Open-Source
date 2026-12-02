"use client";

import { ArrowRight, Sparkles } from "lucide-react";

import { FOCUS_MODE_LABEL } from "@/lib/focus/constants";
import { STREAK_PATTERN_LABEL } from "@/lib/focus/types";
import type { FocusStreak, RecommendationBundle } from "@/lib/focus/types";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils/cn";

/**
 * Focus Home hero.
 *
 * Composes the streak badge + recommendation bundle into one calm
 * primary card so the user lands on ONE clear "do this next" signal.
 */
export function FocusHero({
  recommendation,
  streak,
  className,
}: {
  recommendation: RecommendationBundle;
  streak: FocusStreak;
  className?: string;
}) {
  return (
    <Card
      className={cn(
        "relative overflow-hidden p-8 md:p-10",
        "bg-gradient-to-br from-card via-card to-card/80",
        "border-border/40 shadow-elevation3",
        className,
      )}
    >
      <Card.Header className="p-0 pb-6">
        <div className="flex items-center gap-2">
          <Badge variant="focus" className="px-3 py-1">
            <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            {STREAK_PATTERN_LABEL[streak.pattern]} · {streak.density_pct}%
          </Badge>
          {recommendation.recommended_mode ? (
            <Badge variant="outline" className="px-3 py-1">
              Recommended: {FOCUS_MODE_LABEL[recommendation.recommended_mode]}
            </Badge>
          ) : null}
        </div>
        <Card.Title className="mt-6 max-w-2xl text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
          {recommendation.headline}
        </Card.Title>
        {recommendation.task_reason ? (
          <Card.Description className="mt-3 max-w-2xl text-base text-muted-foreground">
            {recommendation.task_reason}
          </Card.Description>
        ) : null}
      </Card.Header>

      <Card.Footer className="mt-6 flex flex-wrap items-center gap-3 p-0">
        <Button asChild variant="default" size="lg" className="px-6">
          <a href="/focus/start" className="inline-flex items-center gap-2">
            Plan session
            <ArrowRight className="h-4 w-4" />
          </a>
        </Button>
        <Button asChild variant="ghost" size="lg" className="px-6">
          <a href="/focus/history">Past sessions</a>
        </Button>
        <p className="basis-full text-xs text-muted-foreground/70">{streak.summary}</p>
      </Card.Footer>
    </Card>
  );
}
