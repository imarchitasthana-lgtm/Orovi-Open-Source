/**
 * Orovi — Focus-pillar public constants.
 *
 * Shared between fixtures, derivers, components, and tests. The
 * constants here are tiny public primitives; types live in `./types`.
 */

import {
  DEFAULT_DURATION_MINUTES as _DDM,
} from "./types";

export {
  AMBIENT_AUDIO,
  AMBIENT_AUDIO_LABEL,
  AMBIENT_VARIANT_DESCRIPTION,
  AMBIENT_VARIANT_LABEL,
  AMBIENT_VARIANTS,
  DISTRACTION_KIND_LABEL,
  DISTRACTION_KINDS,
  DISTRACTION_STATUSES,
  DISTRACTION_STATUS_LABEL,
  DURATION_PRESETS_MINUTES,
  ENERGY_AFTER_LABEL,
  ENERGY_AFTER_VALUES,
  FOCUS_EMPTY_VARIANTS,
  FOCUS_EMPTY_VARIANT_LABEL,
  FOCUS_FIXTURE_NOW,
  FOCUS_INSIGHT_CATEGORIES,
  FOCUS_INSIGHT_CATEGORY_LABEL,
  FOCUS_INSIGHT_SEVERITIES,
  FOCUS_INSIGHT_SEVERITY_LABEL,
  FOCUS_MODE_DESCRIPTION,
  FOCUS_MODE_LABEL,
  FOCUS_MODES,
  FOCUS_SESSION_STATE_LABEL,
  FOCUS_SESSION_STATES,
  MAX_DURATION_MINUTES,
  PROJECT_KINDS,
  SESSION_QUALITIES,
  SESSION_QUALITY_LABEL,
  SIDEKICK_CAPABILITIES,
  SIDEKICK_CAPABILITY_LABEL,
  STREAK_PATTERN_LABEL,
  STREAK_PATTERNS,
} from "./types";

/**
 * Local re-export of `DEFAULT_DURATION_MINUTES` so derivers can
 * reference it directly when computing derivatives (e.g.
 * `DEFAULT_GAP_MINUTES`).
 */
export const DEFAULT_DURATION_MINUTES = _DDM;

/* ----------------------------------------------------------------- */
/* Math anchors — shared across derivers + components                 */
/* ----------------------------------------------------------------- */

/** Time-of-day band for streak "morning" pattern. */
export const MORNING_BAND_START_HOUR = 6;
export const MORNING_BAND_END_HOUR = 11;

/** Working-day window for calendar slot picker. */
export const WORK_START_HOUR = 8;
export const WORK_END_HOUR = 18;

/** Default focused-work block — mirrors calendar TARGET_MINUTES. */
export const DEFAULT_GAP_MINUTES = DEFAULT_DURATION_MINUTES;

/** "Quiet" criteria for the `all_caught_up` empty-state variant. */
export const QUIET_WINDOW_HOURS = 72;

/** Window for "first_plan" empty-state (no recent sessions). */
export const RECENT_WINDOW_DAYS = 14;
// The 7-day rhythm window: mornings last week (see derive-focus-streak).
export const RECENT_7D_DAYS = 7;

/** Sessions inspected before inferring user pace. */
export const HISTORY_WINDOW = 6;

/** Recovery-pattern thresholds. */
export const SHORT_DURATION_MIN = 25;
export const LONG_DURATION_MIN = 90;

/** Quality-band + energy math anchors. */
export const QUALITY_TO_NEXT_DURATION_MIN = {
  flow: 120,
  productive: 90,
  scattered: 45,
  stuck: 25,
} as const;

export const QUALITY_TO_BREAK_MIN = {
  flow: 20,
  productive: 15,
  scattered: 25,
  stuck: 30,
} as const;

/* ----------------------------------------------------------------- */
/* Audio-resilience note                                              */
/* ----------------------------------------------------------------- */

/** Surfaced in the audio selector explaining that real sound assets
 *  aren't bundled. UI shows the options; runtime is silent. */
export const AMBIENT_VOICES_NOTE =
  "Sound assets are externalized for the demo. The selector shows options, the session runs silently by default.";

/* ----------------------------------------------------------------- */
/* Deterministic ID generator                                        */
/* ----------------------------------------------------------------- */

/**
 * Counter-based ID generator. Replaces `Math.random()` so test
 * renders are deterministic and monotonic.
 */
let _counter = 0;
export function nextFocusId(prefix: string): string {
  _counter += 1;
  return `${prefix}-${_counter.toString(36)}`;
}
export function resetFocusIdCounter(): void {
  _counter = 0;
}
