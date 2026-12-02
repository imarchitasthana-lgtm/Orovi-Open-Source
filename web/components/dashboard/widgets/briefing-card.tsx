"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiCall } from "@/lib/api/client";
import type { WidgetInstance } from "@/lib/widgets/types";
import type { DeviceSurfaceProfile } from "@/lib/responsive/types";
import { WidgetShell } from "../widget-shell";

const briefingSchema = z.object({
  focus_suggestion: z.string(),
  tasks: z.object({ top_3: z.array(z.string()), total_open: z.number() }),
});

export function BriefingCardWidget({
  widget,
  editing,
  onResize,
  onPriority,
  onHide,
  onRemove,
  onMoveToIndex,
  totalWidgets,
  dragHandleProps,
  dragging,
  lifted,
  dragDeltaPx,
  surface,
}: {
  widget: WidgetInstance;
  editing: boolean;
  onResize?: (size: WidgetInstance["size"]) => void;
  onPriority?: (priority: WidgetInstance["priority"]) => void;
  onHide?: () => void;
  onRemove?: () => void;
  onMoveToIndex?: (index: number) => void;
  totalWidgets: number;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement> & { "aria-grabbed"?: boolean };
  dragging?: boolean;
  lifted?: boolean;
  dragDeltaPx?: number;
  surface: DeviceSurfaceProfile;
}) {
  const brief = useQuery({
    queryKey: ["widgets", "briefing", "morning"],
    queryFn: ({ signal }) =>
      apiCall({ path: "/api/v1/widgets/briefing/morning", schema: briefingSchema, signal }),
    staleTime: 60_000,
  });
  const content = brief.isPending ? (
    <p className="p-5 text-sm text-muted-foreground">Preparing your briefing…</p>
  ) : brief.isError ? (
    <div className="space-y-3 p-5">
      <p className="text-sm text-muted-foreground">We couldn’t load your briefing.</p>
      <button className="text-sm text-primary underline" onClick={() => void brief.refetch()}>
        Try again
      </button>
    </div>
  ) : (
    <div className="space-y-4 p-5 text-sm">
      <p className="whitespace-pre-line leading-7 text-foreground">
        {brief.data?.tasks.total_open ? `You have ${brief.data.tasks.total_open} open ${brief.data.tasks.total_open === 1 ? "task" : "tasks"}. Choose one clear next step for today.` : "Choose one thing you’d like to make progress on today."}
      </p>
      {brief.data?.tasks.top_3.length ? (
        <ul className="space-y-2 border-t border-border pt-4 text-muted-foreground">
          {brief.data.tasks.top_3.map((task, index) => (
            <li key={index}>{task}</li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Add a task to start shaping your day.</p>
      )}
    </div>
  );

  return (
    <WidgetShell
      widget={widget}
      editing={editing}
      tone="focus"
      onResize={onResize}
      onPriority={onPriority}
      onHide={onHide}
      onRemove={onRemove}
      dragHandleProps={dragHandleProps}
      dragging={dragging}
      lifted={lifted}
      dragDeltaPx={dragDeltaPx}
    >
      {content}
    </WidgetShell>
  );
}
