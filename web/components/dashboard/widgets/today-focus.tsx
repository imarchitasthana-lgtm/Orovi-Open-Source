"use client";

import * as React from "react";

import { TodayFocus } from "@/app/(app)/dashboard/components/today-focus";
import { useTasks } from "@/hooks/use-dashboard";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/**
 * `<TodayFocusWidget>` — first-party widget renderer.
 *
 * Maps the registry's `today_focus` kind to the existing
 * `<TodayFocus>` dashboard component. Wraps it in the universal
 * `<WidgetShell>` chrome so the grid reads as a single surface.
 */

export function TodayFocusWidget({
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
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement> & {
    "aria-grabbed"?: boolean;
  };
  dragging?: boolean;
  lifted?: boolean;
  dragDeltaPx?: number;
  surface: import("@/lib/responsive/types").DeviceSurfaceProfile;
}) {
  const tasksQuery = useTasks();
  const hasNoTasks = (tasksQuery.data?.length ?? 0) === 0;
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
      <TodayFocus
        tasks={tasksQuery.data}
        isLoading={tasksQuery.isLoading && hasNoTasks}
      />
    </WidgetShell>
  );
}
