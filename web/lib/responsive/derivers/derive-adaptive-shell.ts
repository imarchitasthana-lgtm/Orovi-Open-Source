/**
 * Orovi — Adaptive-shell deriver.
 *
 * Pure. Folds (DeviceSurfaceProfile, Orientation, CapabilityProfile)
 * into the `CapabilityPack` that the dispatcher components read.
 *
 * The pack answers two questions:
 *   1. Which panes should be visible? (panesVisible)
 *   2. How wide should each pane be?     (panesColumns, in 12-col tracks)
 *
 * Shape vs. pack: the shape is the high-level switch (single_column,
 * three_panel, …); the pack is the resolver that fills out which
 * panes the dispatcher needs to render. Tests can reason about
 * either — catching regressions in either layer independently.
 */

import {
  applyCapabilityBias,
  deriveAdaptiveShellShape,
} from "../devices";
import type {
  AdaptiveShellShape,
  CapabilityProfile,
  CapabilityPack,
  DeviceSurfaceProfile,
  Orientation2,
  PaneKind,
} from "../types";

/**
 * Per-shape visibility map. The closed shape taxonomy makes this a
 * straight lookup with no fallback branching; adding a new shape
 * requires adding a row here.
 */
const PANE_VISIBILITY: Record<AdaptiveShellShape, Record<PaneKind, boolean>> = {
  single_column: {
    navigation: false,
    primary: true,
    ai_panel: false,
    sub_detail: false,
    ambient_analytics: false,
    command_strip: false,
  },
  two_column_compact: {
    navigation: true,
    primary: true,
    ai_panel: false,
    sub_detail: false,
    ambient_analytics: false,
    command_strip: false,
  },
  two_column: {
    navigation: true,
    primary: true,
    ai_panel: false,
    sub_detail: false,
    ambient_analytics: false,
    command_strip: false,
  },
  three_panel: {
    navigation: true,
    primary: true,
    ai_panel: true,
    sub_detail: false,
    ambient_analytics: false,
    command_strip: false,
  },
  master_detail: {
    navigation: true,
    primary: true,
    ai_panel: true,
    sub_detail: true,
    ambient_analytics: false,
    command_strip: false,
  },
  command_center: {
    navigation: true,
    primary: true,
    ai_panel: true,
    sub_detail: true,
    ambient_analytics: true,
    command_strip: true,
  },
};

/**
 * Per-shape column tracks (out of 12). Same lookup shape as
 * visibility; panes not in the visibility map carry 0 tracks.
 *
 * Numbers were chosen against Apple HIG (≤2 cols on mobile), Stripe
 * Dashboard (3 cols on laptop) and Linear (master/detail on desktop).
 */
const PANE_COLUMNS: Record<AdaptiveShellShape, Record<PaneKind, number>> = {
  single_column: {
    navigation: 0,
    primary: 12,
    ai_panel: 0,
    sub_detail: 0,
    ambient_analytics: 0,
    command_strip: 0,
  },
  two_column_compact: {
    navigation: 3,
    primary: 9,
    ai_panel: 0,
    sub_detail: 0,
    ambient_analytics: 0,
    command_strip: 0,
  },
  two_column: {
    navigation: 3,
    primary: 9,
    ai_panel: 0,
    sub_detail: 0,
    ambient_analytics: 0,
    command_strip: 0,
  },
  three_panel: {
    navigation: 2,
    primary: 7,
    ai_panel: 3,
    sub_detail: 0,
    ambient_analytics: 0,
    command_strip: 0,
  },
  master_detail: {
    navigation: 2,
    primary: 5,
    ai_panel: 3,
    sub_detail: 2,
    ambient_analytics: 0,
    command_strip: 0,
  },
  command_center: {
    navigation: 2,
    primary: 4,
    ai_panel: 3,
    sub_detail: 2,
    ambient_analytics: 1,
    command_strip: 12, // full-width overlay below the 12-col grid.
  },
};

/**
 * Build a `CapabilityPack` from the three axes. The dispatcher
 * components read this and render panes accordingly.
 */
export function deriveCapabilityPack(input: {
  surface: DeviceSurfaceProfile;
  orientation: Orientation2;
  capability: CapabilityProfile;
}): CapabilityPack {
  const baseShape = deriveAdaptiveShellShape(input);
  const shape = applyCapabilityBias(baseShape, input.capability);
  return {
    shape,
    surface: input.surface,
    capability: input.capability,
    orientation: input.orientation,
    panesVisible: PANE_VISIBILITY[shape],
    panesColumns: PANE_COLUMNS[shape],
  };
}

export const __testables = {
  PANE_VISIBILITY,
  PANE_COLUMNS,
};
