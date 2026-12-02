import { Calendar } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

import {
  MEMORY_CATEGORY_LABEL,
  MEMORY_SOURCE_LABEL,
  memoryImportanceTier,
  type MemoryTimelineMoment,
} from "@/lib/memory";

/**
 * Memory timeline section — vertical chronological highlights.
 *
 * Each moment renders with a significance dot whose fill is
 * derived from importance tier (high → primary, medium → warning,
 * low → secondary). The dot is paired with category + source
 * text so the meaning is never colour-only. The surface is pure
 * presentation; nothing else imports this.
 */
export function MemoryTimelineSection({
  moments,
  className,
}: {
  moments: MemoryTimelineMoment[];
  className?: string;
}) {
  if (moments.length === 0) {
    return (
      <section
        className={cn("rounded-xl border border-border bg-card p-5 shadow-sm", className)}
        aria-label="Memory timeline"
      >
        <header className="flex items-start gap-3">
          <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Calendar className="h-4 w-4" />
          </span>
          <h3 className="font-medium leading-tight text-foreground">Timeline</h3>
        </header>
        <p className="mt-3 text-sm text-muted-foreground">
          No memory moments in the last 30 days. Older memories are still in the bank — open the controls to view them.
        </p>
      </section>
    );
  }
  return (
    <section
      className={cn("rounded-xl border border-border bg-card p-5 shadow-sm", className)}
      aria-label="Memory timeline"
    >
      <header className="flex items-start gap-3">
        <span aria-hidden="true" className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
          <Calendar className="h-4 w-4" />
        </span>
        <div>
          <h3 className="font-medium leading-tight text-foreground">Timeline</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {moments.length} {moments.length === 1 ? "memory moment" : "memory moments"} in the last 30 days
          </p>
        </div>
      </header>

      <ol className="relative mt-4 space-y-3 border-l border-border pl-5">
        {moments.map((moment) => {
          const tier = memoryImportanceTier(moment.importance);
          const dotCls =
            tier === "high"
              ? "bg-primary ring-4 ring-primary/15"
              : tier === "medium"
                ? "bg-warning ring-4 ring-warning/15"
                : "bg-secondary ring-4 ring-secondary/15";
          return (
            <li key={moment.memory_id} className="relative">
              <span
                aria-hidden="true"
                className={cn("absolute -left-[27px] top-1.5 h-2.5 w-2.5 rounded-full", dotCls)}
              />
              <div className="flex flex-wrap items-baseline gap-2">
                <time dateTime={moment.iso} className="text-xs tabular-nums text-muted-foreground">
                  {moment.date}
                </time>
                <Badge variant="secondary">{MEMORY_CATEGORY_LABEL[moment.category]}</Badge>
                <span className="text-xs text-muted-foreground">· {MEMORY_SOURCE_LABEL[moment.source]}</span>
              </div>
              <h4 className="mt-1 font-medium text-foreground">{moment.title}</h4>
              <p className="mt-0.5 text-sm text-muted-foreground">{moment.body}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
