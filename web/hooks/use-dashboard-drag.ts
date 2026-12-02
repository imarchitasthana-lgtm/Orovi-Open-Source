"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { columnsFor } from "@/lib/widgets/grid";
import type { DeviceSurfaceProfile } from "@/lib/responsive/types";
import type { WidgetInstance } from "@/lib/widgets/types";

/**
 * Orovi — Dashboard drag-and-drop hook.
 *
 * One hook per draggable widget. Exposes a drag handle's pointer
 * and keyboard handlers plus a snap-to-column derivation. The
 * hook owns the transient drag state — the dashboard reads it
 * only when the user releases, at which point the renderer
 * dispatches `MOVE_WIDGET`.
 *
 * Three activation paths:
 *   - Pointer (mouse, touch, pen): `onPointerDown` captures the
 *     pointer; `onPointerMove` updates the live delta; release
 *     commits the column snap.
 *   - Keyboard: `onKeyDown` listens for Space / Enter to lift the
 *     widget, Arrow keys to step a column, Space / Enter again to
 *     drop.
 *   - Programmatic: `commit(column)` lets the editor buttons
 *     trigger keyboard-equivalent moves without pointer events.
 *
 * Reduced motion: no animation feedback; behavioural parity only.
 */

export interface UseDashboardDragOptions {
  widget: WidgetInstance;
  surface: DeviceSurfaceProfile;
  /** Total widgets in the active workspace — keeps the index
   *  clamp honest on first activation. */
  totalWidgets: number;
  /** Initial index of the widget — used to compute snap targets. */
  index: number;
  onCommit: (toIndex: number) => void;
  /** Optional resolver for keyboard-move column → index. */
  onKeyboardMove?: (deltaColumns: number) => number;
  disabled?: boolean;
}

export interface UseDashboardDrag {
  /** True while a drag is in flight (pointer or keyboard). */
  dragging: boolean;
  /** True after a lift but before a drop (keyboard mode). */
  lifted: boolean;
  /** Live column differential from the original column. */
  deltaColumns: number;
  /** Live pixel differential from the activation point. */
  deltaPx: number;
  /** Keyboard commit resolver — returns the new index. */
  handleKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  handlePointerDown: (event: ReactPointerEvent<HTMLElement>) => void;
  /** Programmatic commit (used by external "Move left/right" buttons). */
  commit: (deltaColumns: number) => void;
  /** Cancel any in-flight drag without committing. */
  cancel: () => void;
}

export function useDashboardDrag(
  options: UseDashboardDragOptions,
): UseDashboardDrag {
  const {
    widget,
    surface,
    index,
    totalWidgets,
    onCommit,
    onKeyboardMove,
    disabled,
  } = options;

  const [dragging, setDragging] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [deltaColumns, setDeltaColumns] = useState(0);
  const [deltaPx, setDeltaPx] = useState(0);

  const startXRef = useRef<number | null>(null);
  const lastColumnRef = useRef(0);
  const columnWidthRef = useRef<number>(0);

  const clampIndex = useCallback(
    (candidate: number): number => {
      const max = Math.max(0, totalWidgets - 1);
      return Math.max(0, Math.min(max, candidate));
    },
    [totalWidgets],
  );

  const cancel = useCallback(() => {
    setDragging(false);
    setLifted(false);
    setDeltaColumns(0);
    setDeltaPx(0);
    startXRef.current = null;
    lastColumnRef.current = 0;
  }, []);

  const commit = useCallback(
    (delta: number) => {
      const target = onKeyboardMove
        ? onKeyboardMove(delta)
        : clampIndex(index + delta);
      onCommit(clampIndex(target));
      cancel();
    },
    [onKeyboardMove, clampIndex, index, onCommit, cancel],
  );

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (disabled) return;
      // Only the primary button for mouse; any pointer for touch.
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      setDragging(true);
      startXRef.current = event.clientX;
      lastColumnRef.current = 0;
      const grid = event.currentTarget.closest<HTMLElement>(
        "[data-grid-root='true']",
      );
      const cols = grid
        ? Math.max(
            1,
            Math.floor(grid.getBoundingClientRect().width / columnsFor(surface)),
          )
        : columnsFor(surface);
      columnWidthRef.current = cols > 0 ? cols : 1;
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        /* jsdom / older browsers — pointer capture is optional. */
      }
    },
    [disabled, surface],
  );

  // Pointer move / up listeners are attached via document so the
  // user can drag past the widget's bounding box.
  useEffect(() => {
    if (!dragging) return;

    const onMove = (event: PointerEvent) => {
      if (startXRef.current === null) return;
      const delta = event.clientX - startXRef.current;
      setDeltaPx(delta);
      const columnWidth = columnWidthRef.current;
      const cols = columnsFor(surface);
      const raw = columnWidth > 0 ? Math.round(delta / columnWidth) : 0;
      const clamped = Math.max(-index, Math.min(cols - 1, raw));
      setDeltaColumns(clamped);
      lastColumnRef.current = clamped;
    };

    const onUp = () => {
      const target = clampIndex(index + lastColumnRef.current);
      onCommit(target);
      cancel();
    };

    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, index, surface, onCommit, clampIndex, cancel]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLElement>) => {
      if (disabled) return;
      switch (event.key) {
        case " ":
        case "Enter": {
          event.preventDefault();
          if (!lifted) {
            setLifted(true);
            setDragging(true);
          } else {
            commit(0);
          }
          return;
        }
        case "ArrowLeft": {
          event.preventDefault();
          setDeltaColumns((c) => Math.max(-index, c - 1));
          if (lifted) commit(-1);
          return;
        }
        case "ArrowRight": {
          event.preventDefault();
          setDeltaColumns((c) =>
            Math.min(columnsFor(surface) - 1, c + 1),
          );
          if (lifted) commit(1);
          return;
        }
        case "Escape": {
          event.preventDefault();
          cancel();
          return;
        }
        default:
          return;
      }
    },
    [lifted, cancel, commit, surface, index, disabled],
  );

  return {
    dragging,
    lifted,
    deltaColumns,
    deltaPx,
    handleKeyDown,
    handlePointerDown,
    commit,
    cancel,
  };
}
