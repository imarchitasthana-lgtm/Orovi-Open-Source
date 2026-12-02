"use client";

import * as React from "react";

import { AiInsightCard } from "@/app/(app)/dashboard/components/ai-insight-card";
import { useJournalRecent, useJournalToday } from "@/hooks/use-journal";
import { useTasks } from "@/hooks/use-dashboard";
import type { WidgetInstance } from "@/lib/widgets/types";
import type { InsightContext } from "@/components/ui/insight-rule";
import { WidgetError } from "@/components/ui/widget-error";
import { WidgetShell } from "../widget-shell";

/**
 * `<AiInsightWidget>` — `ai_insight` widget renderer.
 *
 * Bridges the existing `<AiInsightCard>` to the widget framework.
 * The shell additionally renders the widget's tone — "calm" —
 * distinguishing it from action-oriented widgets.
 */

export function AiInsightWidget({
  widget,
  editing,
  onResize,
  onPriority,
  onHide,
  onRemove,
  dragHandleProps,
  dragging,
  lifted,
  dragDeltaPx,
}: {
  widget: WidgetInstance;
  editing: boolean;
  onResize?: (size: WidgetInstance["size"]) => void;
  onPriority?: (priority: WidgetInstance["priority"]) => void;
  onHide?: () => void;
  onRemove?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement> & {
    "aria-grabbed"?: boolean;
  };
  dragging?: boolean;
  lifted?: boolean;
  dragDeltaPx?: number;
}) {
  const tasksQuery = useTasks();
  const journalTodayQuery = useJournalToday();
  const journalRecentQuery = useJournalRecent(7);
  const insightContext: InsightContext = {
    tasks: tasksQuery.data ?? [],
    journalToday: journalTodayQuery.data,
    journalRecent: journalRecentQuery.data ?? [],
    // The legacy reading screen still uses demo data; never infer personal activity from it.
    books: [],
  };
  return (
    <WidgetShell
      widget={widget}
      editing={editing}
      tone="calm"
      onResize={onResize}
      onPriority={onPriority}
      onHide={onHide}
      onRemove={onRemove}
      dragHandleProps={dragHandleProps}
      dragging={dragging}
      lifted={lifted}
      dragDeltaPx={dragDeltaPx}
    >
      {tasksQuery.isPending || journalRecentQuery.isPending || journalTodayQuery.isPending ? (
        <p className="p-5 text-sm text-muted-foreground">Loading your recorded activity…</p>
      ) : tasksQuery.isError || journalRecentQuery.isError || journalTodayQuery.isError ? (
        <WidgetError
          title="Suggestions unavailable"
          message="Your activity could not be loaded."
          onRetry={() => {
            void tasksQuery.refetch();
            void journalRecentQuery.refetch();
            void journalTodayQuery.refetch();
          }}
        />
      ) : (
        <AiInsightCard context={insightContext} />
      )}
    </WidgetShell>
  );
}
