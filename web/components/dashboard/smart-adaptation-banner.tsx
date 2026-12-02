"use client";

import * as React from "react";
import { Clock, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";
import type { WidgetInstance } from "@/lib/widgets/types";
import type { AdaptationRecommendation } from "@/lib/widgets/interaction-log";

/**
 * `<SmartAdaptationBanner>` — quiet "stale widget" nudge.
 *
 * Lives just under the workspace tabs. Reads its recommendations
 * from `useInteractionLog().deriveAdaptations(...)` and renders up
 * to N candidates with a one-click Hide CTA. Each Hide dispatches
 * `SET_WIDGET_VISIBILITY` through the dashboard reducer; the
 * server-side sync layer mirrors that change over the outbox.
 */

export interface SmartAdaptationBannerProps {
  recommendations: readonly AdaptationRecommendation[];
  widgets: readonly WidgetInstance[];
  windowDays: number;
  onHide: (widgetId: string) => void;
  onDismiss: () => void;
  className?: string;
  maxCandidates?: number;
}

const DEFAULT_MAX_CANDIDATES = 3;

export function SmartAdaptationBanner({
  recommendations,
  widgets,
  windowDays,
  onHide,
  onDismiss,
  className,
  maxCandidates = DEFAULT_MAX_CANDIDATES,
}: SmartAdaptationBannerProps) {
  if (recommendations.length === 0) return null;

  const candidates = recommendations.slice(0, maxCandidates);
  const hiddenFromWidget = (id: string) =>
    widgets.find((w) => w.id === id)?.kind ?? "this widget";

  return (
    <section
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-warning/30 bg-card/60 p-4",
        className,
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning/15 text-warning"
        >
          <Clock className="h-4 w-4" />
        </span>
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-warning">
            Quiet observation
          </p>
          <p className="text-sm text-foreground">
            {recommendations.length === 1
              ? `1 widget hasn't been used in ${windowDays}+ days.`
              : `${recommendations.length} widgets haven't been used in ${windowDays}+ days.`}
          </p>
          <p className="text-xs text-muted-foreground">
            Hidden widgets stay in the grid; you can bring them back any time from the widget menu.
          </p>
        </div>
      </div>

      <ul className="flex flex-wrap gap-2">
        {candidates.map((rec) => (
          <li
            key={rec.widgetId}
            className="flex items-center gap-2 rounded-xl border border-border/40 bg-card/70 px-3 py-1.5 text-xs"
          >
            <span className="text-foreground">
              {humanizeKind(hiddenFromWidget(rec.widgetId))}
            </span>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onHide(rec.widgetId)}
              iconLabel="Hide this widget"
              className="h-6 px-2 text-[11px]"
            >
              <EyeOff aria-hidden="true" className="mr-1 h-3 w-3" />
              Hide
            </Button>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-end gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          iconLabel="Dismiss observation"
        >
          Not now
        </Button>
      </div>
    </section>
  );
}

function humanizeKind(kind: string): string {
  return kind.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
