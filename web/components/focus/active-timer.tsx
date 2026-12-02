"use client";

import { Pause, Play, Plus, Square } from "lucide-react";

import Card from "./_card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

import { FOCUS_MODE_LABEL } from "@/lib/focus/constants";
import type { ActiveSession, PausedSession } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * Active session timer — distraction-free card.
 *
 * Pure presentation. The parent (the live session interactive
 * wrapper) controls the play/pause/end state and feeds `elapsedMs`.
 */
export function ActiveTimer({
  session,
  elapsedMs,
  isPaused,
  onPauseToggle,
  onExtend,
  onEnd,
}: {
  session: ActiveSession | PausedSession;
  elapsedMs: number;
  isPaused: boolean;
  onPauseToggle: () => void;
  onExtend: (extraMinutes: number) => void;
  onEnd: () => void;
}) {
  const plannedMs = session.plan.planned_duration_minutes * 60 * 1000;
  const remainingMs = Math.max(0, plannedMs - elapsedMs);
  const ratio = Math.min(1, elapsedMs / plannedMs);

  const hh = Math.floor(remainingMs / (60 * 60 * 1000));
  const mm = Math.floor((remainingMs % (60 * 60 * 1000)) / (60 * 1000));
  const ss = Math.floor((remainingMs % (60 * 1000)) / 1000);
  const display =
    hh > 0
      ? `${hh}:${mm.toString().padStart(2, "0")}:${ss.toString().padStart(2, "0")}`
      : `${mm}:${ss.toString().padStart(2, "0")}`;

  return (
    <Card className="p-10 md:p-14">
      <Card.Header className="p-0 items-center text-center">
        <Badge variant="focus" className="mx-auto px-3 py-1">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full bg-focus",
                !isPaused && "motion-safe:animate-pulse",
              )}
              aria-hidden
            />
            {isPaused ? "Paused" : "In focus"} · {FOCUS_MODE_LABEL[session.plan.mode]}
          </span>
        </Badge>
        <Card.Title
          className={cn(
            "mt-10 font-semibold tracking-tighter tabular-nums",
            "text-6xl md:text-7xl lg:text-8xl",
          )}
        >
          {display}
        </Card.Title>
        <Card.Description className="mt-3 text-sm text-muted-foreground">
          Planned {session.plan.planned_duration_minutes} min · {Math.round(ratio * 100)}% elapsed
        </Card.Description>
      </Card.Header>

      <div className="mt-10 px-2 md:px-12">
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-muted/30"
          role="progressbar"
          aria-valuenow={Math.round(ratio * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Session progress: ${Math.round(ratio * 100)} percent`}
        >
          <div
            className="h-full rounded-full bg-focus motion-safe:transition-[width] motion-safe:duration-700"
            style={{ width: `${Math.max(2, ratio * 100)}%` }}
          />
        </div>
      </div>

      <Card.Footer className="mt-10 p-0 flex flex-wrap items-center justify-center gap-2">
        <Button variant="ghost" size="lg" onClick={onPauseToggle}>
          {isPaused ? (
            <span className="inline-flex items-center gap-2">
              <Play className="h-4 w-4" /> Resume
            </span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <Pause className="h-4 w-4" /> Pause
            </span>
          )}
        </Button>
        <Button variant="ghost" size="lg" onClick={() => onExtend(15)}>
          <span className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" /> +15 min
          </span>
        </Button>
        <Button variant="default" size="lg" onClick={onEnd} className="px-6">
          <span className="inline-flex items-center gap-2">
            <Square className="h-4 w-4" /> End &amp; reflect
          </span>
        </Button>
      </Card.Footer>
    </Card>
  );
}
