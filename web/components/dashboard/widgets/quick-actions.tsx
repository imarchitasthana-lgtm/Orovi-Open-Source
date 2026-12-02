"use client";

import * as React from "react";

import { QuickActions } from "@/app/(app)/dashboard/components/quick-actions";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/**
 * `<QuickActionsWidget>` — first-party widget renderer.
 *
 * Bridges the existing `<QuickActions>` to the widget framework.
 * Tone is "focus" — the actions are the user's primary surface
 * for capture moments.
 */

export function QuickActionsWidget({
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
      <QuickActions />
    </WidgetShell>
  );
}
