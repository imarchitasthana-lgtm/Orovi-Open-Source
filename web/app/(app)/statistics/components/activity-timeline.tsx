"use client";

import { CheckCircle2, BookOpen, PenTool, MessageSquare } from "lucide-react";

import { cn } from "@/lib/utils/cn";
import type { TimelineItem } from "@/lib/api/statistics";

interface ActivityTimelineProps {
  items: TimelineItem[];
}

const domainIcons = {
  tasks: CheckCircle2,
  journal: PenTool,
  reading: BookOpen,
  ai: MessageSquare,
};

const domainLabels: Record<TimelineItem["domain"], string> = {
  tasks: "Tasks",
  journal: "Journal",
  reading: "Reading",
  ai: "AI",
};

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
  }).format(date);
}

/**
 * Activity timeline.
 *
 * Renders a vertical, chronologically-ordered list of domain events.
 * The component is intentionally simple and virtualizable-friendly
 * for future large datasets.
 */
export function ActivityTimeline({ items }: ActivityTimelineProps) {
  if (items.length === 0) {
    return (
      <div className="text-sm text-muted-foreground">
        No activity yet. Complete a task, write a journal entry, or start a book to build your timeline.
      </div>
    );
  }

  return (
    <ol className="relative space-y-6 pl-6 before:absolute before:left-2 before:top-1.5 before:h-full before:w-px before:bg-border" aria-label="Activity timeline" role="list">
      {items.map((item) => {
        const Icon = domainIcons[item.domain];
        return (
          <li key={item.id} className="relative">
            <span
              className={cn(
                "absolute -left-6 flex h-4 w-4 items-center justify-center rounded-full border bg-card",
                item.domain === "tasks" && "border-success",
                item.domain === "journal" && "border-primary",
                item.domain === "reading" && "border-warning",
                item.domain === "ai" && "border-secondary-foreground",
              )}
            >
              <Icon aria-hidden="true" className="h-2.5 w-2.5 text-muted-foreground" />
            </span>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="font-medium text-foreground">{domainLabels[item.domain]}</span>
                <span>·</span>
                <time dateTime={item.timestamp}>{formatTimestamp(item.timestamp)}</time>
              </div>
              <p className="text-sm font-medium text-foreground">{item.title}</p>
              {item.description ? (
                <p className="text-sm text-muted-foreground">{item.description}</p>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
