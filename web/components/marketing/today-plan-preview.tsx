import { CalendarDays, CheckCircle2, Circle, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

/**
 * `<TodayPlanPreview>` — static product mock for the landing hero.
 *
 * Shows the "what you'd wake up to" moment: a daily plan Orovi built
 * from the user's goals, journal, and calendar. Purely presentational —
 * no state, no interaction. Rendered as a server component so the
 * landing page ships zero client JS for it.
 */
const PLAN_ROWS = [
  { time: "08:30", title: "Deep work — quarterly review draft", done: true },
  { time: "10:00", title: "Call with Priya about the launch", done: true },
  { time: "12:30", title: "Read 20 pages — The Creative Act", done: false },
  { time: "17:00", title: "Journal — reflect on the week", done: false },
] as const;

export function TodayPlanPreview() {
  return (
    <Card className="overflow-hidden border-border/80 bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
        <div className="space-y-0.5">
        <p className="text-2xs font-medium uppercase tracking-wider text-muted-foreground">Today</p>
        <h3 className="text-base font-semibold tracking-tight text-foreground">Good morning</h3>
        </div>
        <Badge variant="default" className="gap-1 border-primary/20">
          <Sparkles aria-hidden="true" className="h-3 w-3" />
          Planned by Orovi
        </Badge>
      </div>

      {/* Plan rows */}
      <ul className="divide-y divide-border/40">
        {PLAN_ROWS.map((row) => {
          const Icon = row.done ? CheckCircle2 : Circle;
          return (
            <li key={row.time} className="flex items-center gap-3 px-5 py-3.5">
              <span className="w-11 shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                {row.time}
              </span>
              <Icon
                aria-hidden="true"
                className={row.done ? "h-4 w-4 shrink-0 text-primary" : "h-4 w-4 shrink-0 text-muted-foreground/50"}
              />
              <span
                className={
                  row.done
                    ? "text-sm text-muted-foreground line-through decoration-muted-foreground/40"
                    : "text-sm text-foreground"
                }
              >
                {row.title}
              </span>
            </li>
          );
        })}
      </ul>

      {/* AI note */}
      <div className="flex items-start gap-2.5 border-t border-border/60 bg-muted/40 px-5 py-3.5">
        <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-medium text-foreground">Orovi moved deep work to your morning</span> — it read
          your goals and this week&apos;s calendar to find the focus window that fits.
        </p>
      </div>
    </Card>
  );
}