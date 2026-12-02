"use client";

import { useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils/cn";
import { useDeviceProfile } from "@/lib/responsive";
import { TouchTarget } from "./touch-target";

/**
 * SwipeActionRow — touch-first list row that reveals a trailing
 * action on left-swipe and a leading action on right-swipe.
 *
 * The row uses pointer events instead of a dedicated gesture
 * library so it costs nothing on desktop and gracefully degrades
 * to a static row when `(pointer: coarse)` is false.
 *
 * Behaviour rules (tested):
 *   - Trail action shows when the row is dragged ≥ 60px left.
 *   - Leading action shows when the row is dragged ≥ 60px right.
 *   - Releases beyond threshold snap to ±80px and stay open
 *     until the user taps the visible area.
 *   - Desktop / wide layouts never render the gesture; the row
 *     stays full width with both actions optionally shown right.
 *
 * The row never blocks the underlying scroll; if `dy` dominates
 * `dx` we treat it as a scroll and let the parent handle it.
 */

const REVEAL_THRESHOLD = 60;
const SNAP_OFFSET = 80;

export interface SwipeActionRowProps {
  /** The visible body of the row. */
  children: ReactNode;
  /** Rendered behind the row, revealed on left-swipe. */
  trailAction?: ReactNode;
  /** Rendered behind the row, revealed on right-swipe. */
  leadAction?: ReactNode;
  className?: string;
}

export function SwipeActionRow({
  children,
  trailAction,
  leadAction,
  className,
}: SwipeActionRowProps) {
  const device = useDeviceProfile();
  const ref = useRef<HTMLDivElement | null>(null);
  const [dx, setDx] = useState(0);
  const [snap, setSnap] = useState<"none" | "trail" | "lead">("none");

  // Skip gesture entirely on desktop; render a simpler row with
  // both actions visible right.
  if (device.profile !== "mobile" || !device.pointer.coarse) {
    return (
      <div
        className={cn(
          "flex items-center justify-between gap-2",
          className,
        )}
      >
        <div className="flex-1">{children}</div>
        <div className="flex items-center gap-2">
          {leadAction}
          {trailAction}
        </div>
      </div>
    );
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    ref.current.setPointerCapture(e.pointerId);
    setSnap("none");
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current?.hasPointerCapture(e.pointerId)) return;
    // Treat vertical drags as scroll; bubble up unchanged.
    if (Math.abs(e.clientY - (ref.current.dataset.startY ? Number(ref.current.dataset.startY) : e.clientY)) > 20) {
      return;
    }
    // Cap translation so the row never pans past the action width.
    const next = Math.max(-SNAP_OFFSET - 20, Math.min(SNAP_OFFSET + 20, e.movementX + dx));
    setDx(next);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ref.current?.hasPointerCapture(e.pointerId)) return;
    ref.current.releasePointerCapture(e.pointerId);
    if (dx <= -REVEAL_THRESHOLD) setSnap("trail");
    else if (dx >= REVEAL_THRESHOLD) setSnap("lead");
    setDx(0);
  };

  const trailVisible = snap === "trail";
  const leadVisible = snap === "lead";

  return (
    <TouchTarget label="Swipeable row" className={cn("relative w-full", className)}>
      <div className="relative overflow-hidden rounded-xl border border-border bg-card">
        {/* Leading action */}
        {leadAction && (
          <div
            className={cn(
              "absolute inset-y-0 left-0 flex items-center pl-4 pr-2",
              "transition-opacity duration-150",
              leadVisible ? "opacity-100" : "opacity-0",
            )}
          >
            {leadAction}
          </div>
        )}
        {/* Trailing action */}
        {trailAction && (
          <div
            className={cn(
              "absolute inset-y-0 right-0 flex items-center pr-4 pl-2",
              "transition-opacity duration-150",
              trailVisible ? "opacity-100" : "opacity-0",
            )}
          >
            {trailAction}
          </div>
        )}
        {/* Row body — translated by snap state */}
        <div
          ref={ref}
          onPointerDown={(e) => {
            ref.current && ref.current.setAttribute("data-start-y", String(e.clientY));
            onPointerDown(e);
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          className={cn(
            "relative z-10 transition-transform duration-200 ease-out",
            snap === "trail" && "-translate-x-20",
            snap === "lead" && "translate-x-20",
          )}
          style={{
            transform: snap === "none" ? `translateX(${dx}px)` : undefined,
          }}
        >
          {children}
        </div>
      </div>
    </TouchTarget>
  );
}
