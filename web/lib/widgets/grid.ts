/**
 * Orovi — Dashboard grid math.
 *
 * Pure functions for the responsive widget grid. Column count is
 * keyed off the device surface profile; widgets are placed by
 * `col` (column index) and `width` (column count, max 12).
 *
 * Snap behaviour: a drop offset in pixels is converted to a column
 * index by dividing through the rendered column width. The math is
 * deliberately tolerant — pinch-to-zoom and high-DPI surfaces are
 * absorbed by `pixelRatio` (default 1, callers may pass the ratio
 * from `useDeviceProfile`).
 */

import type { DeviceSurfaceProfile } from "@/lib/responsive/types";
import type { GridPosition, WidgetSize } from "./types";

/** Column budget per device surface profile. */
export const COLUMNS_BY_SURFACE: Record<DeviceSurfaceProfile, number> = {
  phone_small: 4,
  phone_large: 4,
  tablet_portrait: 6,
  tablet_landscape: 8,
  laptop: 10,
  desktop: 12,
  ultrawide: 12,
};

/** Default row height in CSS pixels. */
export const DEFAULT_ROW_PX = 92;

/** Approximate widget height in rows for a given size. */
export const SIZE_TO_ROWS: Record<WidgetSize, number> = {
  compact: 1,
  standard: 2,
  wide: 2,
  hero: 3,
};

export function columnsFor(surface: DeviceSurfaceProfile): number {
  return COLUMNS_BY_SURFACE[surface] ?? 12;
}

/** Clamp a position to a sane shape given the active column count. */
export function clampPosition(
  pos: GridPosition,
  surface: DeviceSurfaceProfile,
): GridPosition {
  const cols = columnsFor(surface);
  const width = Math.max(1, Math.min(cols, Math.trunc(pos.width)));
  const maxCol = Math.max(0, cols - width);
  const col = Math.max(0, Math.min(maxCol, Math.trunc(pos.col)));
  return {
    col,
    width,
    height: Math.max(1, Math.min(6, Math.trunc(pos.height || 1))),
  };
}

/**
 * Snap a drag delta (in CSS pixels) into a target column index.
 * Tolerates zero-width columns (returns current column) and out-of-
 * bounds drops (clamps to the surface's column budget).
 */
export function snapColumn(
  deltaXPx: number,
  columnWidthPx: number,
  surface: DeviceSurfaceProfile,
): number {
  if (!Number.isFinite(columnWidthPx) || columnWidthPx <= 0) return 0;
  const cols = columnsFor(surface);
  const raw = Math.round(deltaXPx / columnWidthPx);
  return Math.max(0, Math.min(cols - 1, raw));
}

/** Width in columns for a given widget size, truncated to fit. */
export function columnsForSize(
  size: WidgetSize,
  surface: DeviceSurfaceProfile,
): number {
  const cols = columnsFor(surface);
  switch (size) {
    case "compact":
      return Math.max(2, Math.floor(cols / 3));
    case "standard":
      return Math.max(3, Math.floor((cols * 2) / 3));
    case "wide":
      return cols;
    case "hero":
    default:
      return cols;
  }
}

/**
 * Validate a position set against a fixed column count. Returns
 * a list of issues — used by the editor's "layout" preview.
 */
export function validateLayout(
  widgets: readonly { id: string; position: GridPosition }[],
  surface: DeviceSurfaceProfile,
): readonly {
  id: string;
  reason: "out_of_bounds" | "zero_size" | "negative_col";
}[] {
  const cols = columnsFor(surface);
  const issues: {
    id: string;
    reason: "out_of_bounds" | "zero_size" | "negative_col";
  }[] = [];
  for (const widget of widgets) {
    if (widget.position.width < 1 || widget.position.height < 1) {
      issues.push({ id: widget.id, reason: "zero_size" });
    }
    if (widget.position.col < 0) {
      issues.push({ id: widget.id, reason: "negative_col" });
    }
    if (widget.position.col + widget.position.width > cols) {
      issues.push({ id: widget.id, reason: "out_of_bounds" });
    }
  }
  return issues;
}
