"use client";

import * as React from "react";

import { SmartMetrics } from "@/app/(app)/dashboard/components/smart-metrics";
import { useJournalRecent, useJournalToday } from "@/hooks/use-journal";
import { useTasks } from "@/hooks/use-dashboard";
import { useBooks } from "@/hooks/use-reading";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetError } from "@/components/ui/widget-error";
import { WidgetShell } from "../widget-shell";

/**
 * `<SmartMetricsWidget>` — first-party widget renderer.
 *
 * Bridges the existing `<SmartMetrics>` dashboard component to
 * the framework. Tone is "energy" — metrics are often the user's
 * most-frequently-viewed numbers and deserve a quiet accent ring.
 */

export function SmartMetricsWidget({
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
  const booksQuery = useBooks();

  return (
    <WidgetShell
      widget={widget}
      editing={editing}
      tone="energy"
      onResize={onResize}
      onPriority={onPriority}
      onHide={onHide}
      onRemove={onRemove}
      dragHandleProps={dragHandleProps}
      dragging={dragging}
      lifted={lifted}
      dragDeltaPx={dragDeltaPx}
    >
      {tasksQuery.isError || journalRecentQuery.isError ? (
        <WidgetError
          title="Metrics unavailable"
          message="Your recorded activity could not be loaded."
          onRetry={() => {
            void tasksQuery.refetch();
            void journalRecentQuery.refetch();
          }}
        />
      ) : (
        <SmartMetrics
          tasks={tasksQuery.data}
          journalToday={journalTodayQuery.data}
          journalRecent={journalRecentQuery.data}
          books={booksQuery.data}
        />
      )}
    </WidgetShell>
  );
}
