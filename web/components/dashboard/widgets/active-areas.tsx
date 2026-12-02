"use client";

import * as React from "react";

import { ActiveAreas } from "@/app/(app)/dashboard/components/active-areas";
import { useTasks } from "@/hooks/use-dashboard";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/**
 * `<ActiveAreasWidget>` — first-party widget renderer.
 *
 * Bridges the existing `<ActiveAreas>` dashboard component to
 * the framework.
 */

export function ActiveAreasWidget({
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
  const hasNoTasks = (tasksQuery.data?.length ?? 0) === 0;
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
      <ActiveAreas
        tasks={tasksQuery.data}
        isLoading={tasksQuery.isLoading && hasNoTasks}
      />
    </WidgetShell>
  );
}
