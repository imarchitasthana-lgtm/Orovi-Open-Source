"use client";

import * as React from "react";
import {
  EyeOff,
  GripVertical,
  MoreHorizontal,
  Star,
  Trash2,
} from "lucide-react";

import { cn } from "@/lib/utils/cn";
import { WIDGET_PRIORITIES, WIDGET_SIZES } from "@/lib/widgets/types";
import type {
  WidgetInstance,
  WidgetPriority,
  WidgetSize,
} from "@/lib/widgets/types";
import { getWidgetDefinition } from "@/lib/widgets/registry";

/**
 * `<WidgetShell>` — universal widget container.
 *
 * Wraps every first-party widget renderer with the same chrome
 * (header, menu, drag handle, motion-safe elevation) so the
 * dashboard reads as one design — not ten bespoke surfaces.
 *
 * In `non-editing` mode the chrome collapses to a quiet header
 * strip with the widget label; in `editing` mode the menu, drag
 * handle, and resize controls become available.
 *
 * The shell does not own drag activation — the parent passes a
 * `dragHandleProps` so `useDashboardDrag` owns the listener.
 */

export interface WidgetShellProps {
  widget: WidgetInstance;
  editing: boolean;
  /**
   * Drag handle props from `useDashboardDrag` — spread onto the
   * handle button. When omitted the handle still renders as a
   * hint, but is non-interactive.
   */
  dragHandleProps?: React.HTMLAttributes<HTMLButtonElement> & {
    "aria-grabbed"?: boolean;
  };
  /** Live drag status — drives reduced-motion-friendly affordances. */
  dragging?: boolean;
  lifted?: boolean;
  /** Live drag delta, in pixels. */
  dragDeltaPx?: number;
  /** Edit-mode callbacks. */
  onResize?: (size: WidgetSize) => void;
  onPriority?: (priority: WidgetPriority) => void;
  onHide?: () => void;
  onRemove?: () => void;
  /** Tone semantics — drives the shell's accent ring. */
  tone?: "neutral" | "focus" | "calm" | "energy";
  children: React.ReactNode;
  className?: string;
}

const TONE_RING: Record<NonNullable<WidgetShellProps["tone"]>, string> = {
  neutral: "ring-border/30",
  focus: "ring-primary/40",
  calm: "ring-info/30",
  energy: "ring-warning/30",
};

const TONE_BG: Record<NonNullable<WidgetShellProps["tone"]>, string> = {
  neutral: "bg-card",
  focus: "bg-card",
  calm: "bg-card",
  energy: "bg-card",
};

function priorityLabel(p: WidgetPriority): string {
  switch (p) {
    case "spotlight":
      return "Spotlight";
    case "high":
      return "High";
    case "normal":
      return "Normal";
    case "low":
      return "Low";
  }
}

function sizeLabel(s: WidgetSize): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function WidgetShell({
  widget,
  editing,
  dragHandleProps,
  dragging,
  lifted,
  dragDeltaPx,
  onResize,
  onPriority,
  onHide,
  onRemove,
  tone = "neutral",
  children,
  className,
}: WidgetShellProps) {
  const def = getWidgetDefinition(widget.kind);
  const [menuOpen, setMenuOpen] = React.useState(false);

  const translationStyle: React.CSSProperties =
    dragging && dragDeltaPx
      ? {
          transform: `translate3d(${dragDeltaPx}px, 0, 0)`,
          transition: "none",
        }
      : lifted
        ? { transform: "translate3d(0, -2px, 0)" }
        : {};

  return (
    <section
      role="region"
      aria-label={`${def?.label ?? widget.kind} widget`}
      data-widget-id={widget.id}
      data-widget-kind={widget.kind}
      data-dragging={dragging ? "true" : undefined}
      data-lifted={lifted ? "true" : undefined}
      data-editing={editing ? "true" : undefined}
      className={cn(
        "group/widget relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-border p-5",
        TONE_BG[tone],
        TONE_RING[tone],
        "motion-safe:transition-shadow motion-safe:hover:shadow-elev-2",
        dragging && "z-30 shadow-elev-3",
        className,
      )}
      style={translationStyle}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          {editing ? (
            <button
              type="button"
              aria-label={
                dragging || lifted
                  ? `Drop ${def?.label ?? widget.kind}`
                  : `Drag ${def?.label ?? widget.kind}`
              }
              className={cn(
                "flex h-7 w-7 cursor-grab touch-none items-center justify-center rounded-md border border-border/40 bg-card/70 text-muted-foreground",
                "motion-safe:active:cursor-grabbing",
                dragging || lifted
                  ? "bg-primary/15 text-primary"
                  : "hover:text-foreground",
              )}
              {...dragHandleProps}
            >
              <GripVertical aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-primary">
              {def?.label ?? widget.kind}
            </p>
            {editing ? (
              <p className="text-xs text-muted-foreground">
                {def?.description ?? "Widget"}
              </p>
            ) : null}
          </div>
        </div>

        {editing ? (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                widget.priority === "spotlight"
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : widget.priority === "high"
                    ? "border-warning/40 bg-warning/15 text-warning"
                    : widget.priority === "low"
                      ? "border-border bg-muted/60 text-muted-foreground"
                      : "border-border bg-card/70 text-foreground",
              )}
              aria-label={`Priority: ${priorityLabel(widget.priority)}`}
            >
              {widget.priority === "spotlight" ? (
                <Star aria-hidden="true" className="mr-1 inline h-3 w-3" />
              ) : null}
              {priorityLabel(widget.priority)}
            </span>

            <div className="relative">
              <button
                type="button"
                aria-label={`Open ${def?.label ?? "widget"} menu`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={() => setMenuOpen((m) => !m)}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-border/40 bg-card/70 text-muted-foreground hover:text-foreground"
              >
                <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
              </button>
              {menuOpen ? (
                <WidgetMenu
                  currentSize={widget.size}
                  currentPriority={widget.priority}
                  onResize={(s) => {
                    onResize?.(s);
                    // Size is non-terminal — keep the menu open so
                    // the user can iterate size + priority together.
                  }}
                  onPriority={(p) => {
                    onPriority?.(p);
                  }}
                  onHide={() => {
                    onHide?.();
                    setMenuOpen(false);
                  }}
                  onRemove={() => {
                    onRemove?.();
                    setMenuOpen(false);
                  }}
                  onDismiss={() => setMenuOpen(false)}
                />
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <div className="flex-1">{children}</div>
    </section>
  );
}

function WidgetMenu({
  currentSize,
  currentPriority,
  onResize,
  onPriority,
  onHide,
  onRemove,
  onDismiss,
}: {
  currentSize: WidgetSize;
  currentPriority: WidgetPriority;
  onResize: (s: WidgetSize) => void;
  onPriority: (p: WidgetPriority) => void;
  onHide: () => void;
  onRemove: () => void;
  onDismiss: () => void;
}) {
  const ref = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!ref.current) return;
    const onClick = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) onDismiss();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onDismiss();
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [onDismiss]);

  return (
    <div
      ref={ref}
      role="menu"
      aria-label="Widget actions"
      className="absolute right-0 top-9 z-40 w-56 origin-top-right rounded-xl border border-border/40 bg-card/95 p-2 shadow-elev-3"
    >
      <fieldset className="space-y-1">
        <legend className="px-2 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Size
        </legend>
        <div className="flex flex-wrap gap-1 px-2 pb-2">
          {WIDGET_SIZES.map((s) => (
            <button
              key={s}
              type="button"
              role="menuitemradio"
              aria-checked={currentSize === s}
              onClick={() => onResize(s)}
              className={cn(
                "rounded-md border px-2 py-1 text-xs transition-colors",
                currentSize === s
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-card/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {sizeLabel(s)}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-1">
        <legend className="px-2 pt-1 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Priority
        </legend>
        <div className="flex flex-wrap gap-1 px-2 pb-2">
          {WIDGET_PRIORITIES.map((p) => (
            <button
              key={p}
              type="button"
              role="menuitemradio"
              aria-checked={currentPriority === p}
              onClick={() => onPriority(p)}
              className={cn(
                "rounded-md border px-2 py-1 text-xs transition-colors",
                currentPriority === p
                  ? "border-primary bg-primary/15 text-primary"
                  : "border-border bg-card/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {priorityLabel(p)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="border-t border-border/30">
        <button
          type="button"
          role="menuitem"
          onClick={onHide}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-foreground hover:bg-muted/50"
        >
          <EyeOff aria-hidden="true" className="h-3.5 w-3.5" />
          Hide widget
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={onRemove}
          className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs text-destructive hover:bg-destructive/10"
        >
          <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
          Remove widget
        </button>
      </div>
    </div>
  );
}
