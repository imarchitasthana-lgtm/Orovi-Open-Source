"use client";

import * as React from "react";

import { Card } from "@/components/ui/card";
import { useJournalRecent } from "@/hooks/use-journal";
import { formatDate } from "@/lib/utils/date";
import type { WidgetInstance } from "@/lib/widgets/types";
import { WidgetShell } from "../widget-shell";

/**
 * `<JournalRecentWidget>` — `journal_recent` widget renderer.
 *
 * Compact surface for the trailing 5 journal entries. Renders a
 * quiet, calm shell — no progress bars, no celebratory motion.
 * The empty path is intentional: a single invitation to write.
 */

export function JournalRecentWidget({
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
  const entries = useJournalRecent(widget.size === "compact" ? 3 : 5);
  const recent = (entries.data ?? []).filter((entry) => entry.content.trim()).slice(0, widget.size === "compact" ? 3 : 5);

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
      <Card className="border-border/30 bg-card/40">
        {recent.length === 0 ? (
          <div className="flex flex-col items-start gap-2 p-5">
            <p className="text-sm font-medium text-foreground">
              Your story starts today.
            </p>
            <p className="text-xs text-muted-foreground">
              Capture a thought when you're ready.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border/30">
            {recent.map((entry) => {
              const stamp = entry.updated_at ?? entry.created_at;
              const firstLine =
                entry.content?.split(/\n+/)[0]?.trim() ?? "";
              return (
                <li key={entry.id} className="flex flex-col gap-1 p-4">
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">
                    {stamp ? formatDate(stamp) : "Today"}
                  </p>
                  <p className="line-clamp-2 text-sm text-foreground">
                    {firstLine || "Empty reflection."}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </WidgetShell>
  );
}
