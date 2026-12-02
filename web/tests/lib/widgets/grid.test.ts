/**
 * Orovi — Grid math tests.
 *
 * Confirms the responsive column budget, snap math, and clamp
 * helpers used by the dashboard's widget grid.
 */

import { describe, expect, it } from "vitest";

import {
  COLUMNS_BY_SURFACE,
  SIZE_TO_ROWS,
  clampPosition,
  columnsFor,
  columnsForSize,
  snapColumn,
  validateLayout,
} from "@/lib/widgets/grid";

describe("widgets/grid", () => {
  it("explicit column budget for every device surface", () => {
    expect(COLUMNS_BY_SURFACE.phone_small).toBe(4);
    expect(COLUMNS_BY_SURFACE.phone_large).toBe(4);
    expect(COLUMNS_BY_SURFACE.tablet_portrait).toBe(6);
    expect(COLUMNS_BY_SURFACE.tablet_landscape).toBe(8);
    expect(COLUMNS_BY_SURFACE.desktop).toBe(12);
  });

  it("columnsFor falls back to 12 for unknown surfaces", () => {
    expect(columnsFor("desktop")).toBe(12);
    // @ts-expect-error — runtime check should still return 12
    expect(columnsFor("unknown-surface")).toBe(12);
  });

  it("clampPosition respects column budget and never produces zero-sized cells", () => {
    const clamped = clampPosition(
      { col: 999, width: 99, height: 0 },
      "tablet_portrait",
    );
    expect(clamped.col).toBeLessThanOrEqual(6 - 1);
    expect(clamped.width).toBeLessThanOrEqual(6);
    expect(clamped.height).toBeGreaterThanOrEqual(1);
  });

  it("snapColumn rounds to nearest integer column index", () => {
    expect(snapColumn(0, 80, "desktop")).toBe(0);
    expect(snapColumn(40, 80, "desktop")).toBe(1);
    expect(snapColumn(80, 80, "desktop")).toBe(1);
    expect(snapColumn(800, 80, "desktop")).toBe(10);
    expect(snapColumn(-800, 80, "desktop")).toBe(0);
  });

  it("snapColumn collapses to 0 on zero / negative column width", () => {
    expect(snapColumn(100, 0, "desktop")).toBe(0);
    expect(snapColumn(100, -1, "desktop")).toBe(0);
  });

  it("columnsForSize fits each surface budget", () => {
    expect(columnsForSize("compact", "desktop")).toBeLessThanOrEqual(12);
    expect(columnsForSize("hero", "desktop")).toBe(12);
    expect(columnsForSize("compact", "phone_large")).toBeGreaterThanOrEqual(2);
    expect(columnsForSize("wide", "tablet_portrait")).toBe(6);
  });

  it("validateLayout flags out-of-bounds placements", () => {
    const issues = validateLayout(
      [{ id: "ok", position: { col: 0, width: 4, height: 2 } }],
      "tablet_portrait",
    );
    expect(issues.length).toBe(0);

    const bad = validateLayout(
      [{ id: "big", position: { col: 4, width: 4, height: 1 } }],
      "tablet_portrait",
    );
    expect(bad).toHaveLength(1);
    expect(bad[0]?.reason).toBe("out_of_bounds");
  });

  it("SIZE_TO_ROWS keeps every preset finite and >= 1", () => {
    for (const rows of Object.values(SIZE_TO_ROWS)) {
      expect(rows).toBeGreaterThanOrEqual(1);
    }
  });
});
