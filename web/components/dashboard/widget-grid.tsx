"use client";

import * as React from "react";

import { cn } from "@/lib/utils/cn";
import {
  COLUMNS_BY_SURFACE,
  DEFAULT_ROW_PX,
  SIZE_TO_ROWS,
  columnsFor,
} from "@/lib/widgets/grid";
import { comparePriority } from "@/lib/widgets/types";
import type {
  DeviceSurfaceProfile,
} from "@/lib/responsive/types";
import type { WidgetInstance } from "@/lib/widgets/types";

/**
 * `<WidgetGrid>` — responsive widget container.
 *
 * Renders a single workspace's widget list against a
 * `DeviceSurfaceProfile`. Column count is derived from
 * `COLUMNS_BY_SURFACE`; widget width clamps to the column budget.
 *
 * Ordering: `comparePriority` first, then insertion order. The
 * reducer preserves insertion order, so the comparison is stable
 * across re-renders.
 *
 * The grid root carries `data-grid-root="true"` so the drag hook
 * can resolve the actual rendered column width without
 * re-rendering the dashboard.
 */

export interface WidgetGridProps {
  widgets: readonly WidgetInstance[];
  surface: DeviceSurfaceProfile;
  editing: boolean;
  children?: never;
  className?: string;
  renderWidget: (
    widget: WidgetInstance,
    index: number,
    surface: DeviceSurfaceProfile,
  ) => React.ReactNode;
}

export function WidgetGrid({
  widgets,
  surface,
  editing,
  className,
  renderWidget,
}: WidgetGridProps) {
  const cols = columnsFor(surface);
  const visible = React.useMemo(
    () =>
      widgets
        .filter((w) => !w.hidden)
        .slice()
        .sort((a, b) => {
          const cmp = comparePriority(a.priority, b.priority);
          if (cmp !== 0) return cmp;
          return 0; // stable sort by reducer's preservation.
        }),
    [widgets],
  );

  return (
    <div
      role="grid"
      aria-rowcount={Math.max(1, Math.ceil(visible.length / Math.max(1, cols)))}
      aria-colcount={cols}
      data-grid-root="true"
      data-editing={editing ? "true" : undefined}
      data-surface={surface}
      data-columns={String(cols)}
      className={cn(
        "relative grid w-full gap-4",
        // Column-count utility is forced — Tailwind's JIT can't infer
        // dynamic counts. We use the same breakpoints as
        // `COLUMNS_BY_SURFACE` for visual parity.
        surface === "phone_small" || surface === "phone_large"
          ? "grid-cols-4"
          : surface === "tablet_portrait"
            ? "grid-cols-6"
            : surface === "tablet_landscape"
              ? "grid-cols-8"
              : "grid-cols-12",
        className,
      )}
      style={{
        gridAutoRows: `minmax(${DEFAULT_ROW_PX}px, auto)`,
      }}
    >
      {visible.length === 0 ? (
        <GridEmptySurface cols={cols} surface={surface} editing={editing} />
      ) : (
        visible.map((widget, index) => (
          <React.Fragment key={widget.id}>
            {renderWidget(widget, index, surface)}
          </React.Fragment>
        ))
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- *\
 * Helpers
\* ---------------------------------------------------------------- */

function GridEmptySurface({
  cols,
  surface,
  editing,
}: {
  cols: number;
  surface: DeviceSurfaceProfile;
  editing: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="col-span-full flex min-h-[280px] flex-col items-center justify-center rounded-2xl border border-dashed border-border/40 bg-card/40 p-8 text-center"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
        {editing ? "Empty workspace" : "Build your perfect Orovi workspace"}
      </p>
      <p className="mt-2 max-w-prose text-sm text-muted-foreground">
        {editing
          ? `Choose what matters most to you. The current canvas is ${cols} columns wide on ${surface}.`
          : "Add widgets from the menu to make this space yours. Orovi will remember the layout."}
      </p>
    </div>
  );
}

export function gridSpanForSurface(
  surface: DeviceSurfaceProfile,
  span: number,
): number {
  const cols = COLUMNS_BY_SURFACE[surface] ?? 12;
  return Math.max(1, Math.min(cols, span));
}

export function gridRowSpanFor(size: WidgetInstance["size"]): number {
  return SIZE_TO_ROWS[size] ?? 2;
}
