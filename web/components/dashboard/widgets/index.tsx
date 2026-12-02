"use client";

import * as React from "react";

import type {
  WidgetInstance,
  WidgetKind,
  WidgetSize,
  WidgetPriority,
} from "@/lib/widgets/types";
import type { DeviceSurfaceProfile } from "@/lib/responsive/types";

import { TodayFocusWidget } from "./today-focus";
import { AiInsightWidget } from "./ai-insight";
import { JournalRecentWidget } from "./journal-recent";
import { CalendarUpcomingWidget } from "./calendar-upcoming";
import { SmartMetricsWidget } from "./smart-metrics";
import { ActiveAreasWidget } from "./active-areas";
import { RecentActivityWidget } from "./recent-activity";
import { QuickActionsWidget } from "./quick-actions";
import { BriefingCardWidget } from "./briefing-card";

/**
 * Concrete widget renderers — registry.
 *
 * Each `WidgetKind` resolves to a concrete renderer component.
 * Adapters that read raw data are folded into each renderer; the
 * framework never deals in data hooks directly.
 *
 * Eight of the ten first-party kinds have live renderers; the
 * remaining two (`goals_progress`, `memory_important`) fall
 * through to a `ComingSoon` placeholder so the dashboard never
 * renders a hole when a widget kind is added but unrendered.
 */

/**
 * Drag-handle props — extended with the `aria-grabbed` flag the
 * keyboard-drag interaction requires. Extracted into a named
 * interface so the renderer barrel doesn't carry an inline
 * intersection type (those can occasionally confuse TS strict-mode
 * parsing under deep generic nesting).
 */
export interface DragHandleProps extends React.HTMLAttributes<HTMLButtonElement> {
  "aria-grabbed"?: boolean;
}

export interface WidgetRendererProps {
  widget: WidgetInstance;
  editing: boolean;
  onResize?: (size: WidgetSize) => void;
  onPriority?: (priority: WidgetPriority) => void;
  onHide?: () => void;
  onRemove?: () => void;
  dragHandleProps?: DragHandleProps;
  dragging?: boolean;
  lifted?: boolean;
  dragDeltaPx?: number;
  surface: DeviceSurfaceProfile;
  totalWidgets: number;
}

function ComingSoonPlaceholder({
  widget,
}: WidgetRendererProps): React.ReactElement {
  const kindLabel = widget.kind.replace(/_/g, " ");
  return (
    <div
      data-testid={`widget-placeholder-${widget.kind}`}
      className="flex h-full flex-col items-start gap-2 rounded-2xl border border-dashed border-border/40 bg-card/35 p-5"
    >
      <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
        Coming soon
      </p>
      <p className="text-sm font-medium text-foreground">{kindLabel}</p>
      <p className="text-xs text-muted-foreground">
        The renderer for this widget will land in a later phase.
        You can still reorder and resize it.
      </p>
    </div>
  );
}

/**
 * Module-level renderer cache. Hoisted so React reconciliation
 * sees a stable component identity per kind across renders. The
 * `Record<WidgetKind, …>` form is canonical and avoids parse
 * regressions that the equivalent `[K in WidgetKind]:` mapped
 * type triggers under TS strict-mode.
 */
const RENDERER_CACHE: Record<
  WidgetKind,
  React.ComponentType<WidgetRendererProps>
> = {
  today_focus: TodayFocusWidget,
  ai_insight: AiInsightWidget,
  smart_metrics: SmartMetricsWidget,
  active_areas: ActiveAreasWidget,
  recent_activity: RecentActivityWidget,
  journal_recent: JournalRecentWidget,
  calendar_upcoming: CalendarUpcomingWidget,
  quick_actions: QuickActionsWidget,
  briefing_card: BriefingCardWidget,
  // Phase-2 renderers land in a later round. Until then they
  // route to the ComingSoon placeholder so the dashboard never
  // shows a hole when a kind is added but unrendered.
  goals_progress: ComingSoonPlaceholder,
  memory_important: ComingSoonPlaceholder,
  hub_pulse: ComingSoonPlaceholder,
  capture_inbox: ComingSoonPlaceholder,
  agent_status: ComingSoonPlaceholder,
  integration_status: ComingSoonPlaceholder,
  usage_tokens: ComingSoonPlaceholder,
};

export function getWidgetRenderer(
  kind: WidgetKind,
): React.ComponentType<WidgetRendererProps> {
  return RENDERER_CACHE[kind] ?? ComingSoonPlaceholder;
}
