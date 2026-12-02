"use client";

import * as React from "react";

import { RecentActivityTimeline } from "@/app/(app)/dashboard/components/recent-activity-timeline";
import { useJournalRecent } from "@/hooks/use-journal";
import { useTasks } from "@/hooks/use-dashboard";
import { useBooks } from "@/hooks/use-reading";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/**
 * `<RecentActivityWidget>` — first-party widget renderer.
 *
 * Bridges the existing `<RecentActivityTimeline>` to the
 * widget framework.
 */

export function RecentActivityWidget({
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
  const journalRecentQuery = useJournalRecent(7);
  const booksQuery = useBooks();
  const journalEmpty = (journalRecentQuery.data?.length ?? 0) === 0;

  return (
    <WidgetShell
      widget={widget}
      editing={editing}
      tone="neutral"
      onResize={onResize}
      onPriority={onPriority}
      onHide={onHide}
      onRemove={onRemove}
      dragHandleProps={dragHandleProps}
      dragging={dragging}
      lifted={lifted}
      dragDeltaPx={dragDeltaPx}
    >
      <RecentActivityTimeline
        tasks={tasksQuery.data}
        journalRecent={journalRecentQuery.data}
        books={booksQuery.data}
        isLoading={journalRecentQuery.isLoading && journalEmpty}
      />
    </WidgetShell>
  );
}
