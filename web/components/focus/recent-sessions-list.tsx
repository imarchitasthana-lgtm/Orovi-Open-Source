import { CalendarClock, Captions } from "lucide-react";

import Card from "./_card";
import { Badge } from "@/components/ui/badge";

import { FOCUS_MODE_LABEL } from "@/lib/focus/constants";
import { SESSION_QUALITY_LABEL } from "@/lib/focus/types";
import type { CompletedSession } from "@/lib/focus/types";

import { cn } from "@/lib/utils/cn";

/**
 * Recent-sessions list - vertical timeline of completed sessions.
 * Each row shows mode, duration, quality, distraction count, and a
 * reflection excerpt.
 */
export function RecentSessionsList({
  sessions,
  className,
}: {
  sessions: CompletedSession[];
  className?: string;
}) {
  if (sessions.length === 0) {
    return (
      <Card className="p-6">
        <Card.Header className="p-0">
          <Card.Title className="text-base">No sessions logged yet</Card.Title>
          <Card.Description className="text-sm text-muted-foreground">
            After your first session, Orovi surfaces a calm, no-pressure
            reflection here.
          </Card.Description>
        </Card.Header>
      </Card>
    );
  }
  return (
    <ol className={cn("grid gap-3", className)}>
      {sessions.map((session) => (
        <li key={session.id}>
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="focus" className="px-2.5 py-0.5">
                  {FOCUS_MODE_LABEL[session.plan.mode]}
                </Badge>
                <Badge variant="outline" className="px-2.5 py-0.5">
                  {SESSION_QUALITY_LABEL[session.reflection.quality]}
                </Badge>
                <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <CalendarClock className="h-3 w-3" />
                  {formatStart(session.started_running_at)}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  {session.elapsed_active_minutes}/{session.actual_duration_minutes} min
                </span>
                {session.distractions.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Captions className="h-3 w-3" />
                    {session.distractions.length} capture
                    {session.distractions.length === 1 ? "" : "s"}
                  </span>
                ) : null}
              </div>
            </div>
            {session.reflection.outcome ? (
              <p className="mt-3 text-sm leading-relaxed">
                {session.reflection.outcome}
              </p>
            ) : null}
          </Card>
        </li>
      ))}
    </ol>
  );
}

function formatStart(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}
