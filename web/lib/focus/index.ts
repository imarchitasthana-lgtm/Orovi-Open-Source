/**
 * Orovi — Focus-pillar public API.
 *
 * The barrel re-exports every public symbol from the focus/pillar
 * lib — types, constants, fixtures, and derivers. UI components
 * are NOT re-exported here; they live in `web/components/focus`.
 *
 * Design contract (see docs/focus/focus-redesign.md):
 *   - Composition: FocusSessionInputs bundle — NEVER import siblings
 *   - 5-state machine: planning / active / paused / reflecting / completed
 *   - 5 FocusModes: deep_work / creative / learning / planning / custom
 *   - Non-addictive streak: density / peak / rhythm
 */

export * from "./types";

/* `constants` re-exports `DEFAULT_DURATION_MINUTES` and
   `FOCUS_FIXTURE_NOW` from `./types` — export the rest explicitly to
   avoid the duplicate-export collision in the barrel. */
export {
  DEFAULT_GAP_MINUTES,
  MORNING_BAND_END_HOUR,
  MORNING_BAND_START_HOUR,
  QUIET_WINDOW_HOURS,
  RECENT_7D_DAYS,
  RECENT_WINDOW_DAYS,
  WORK_END_HOUR,
  WORK_START_HOUR,
} from "./constants";
export * from "./fixtures";

/* Derivers — names match the file exported from. */
export { deriveFocusEmptyState, focusEmptyStateFor } from "./derive-empty-state";
export { __testables as emptyStateTestables } from "./derive-empty-state";

export {
  deriveRecommendationBundle,
  pickFocusTask,
  pickFocusSlot,
  pickFocusDuration,
  scoreFocusCandidate,
} from "./derive-recommendation";
export { __testables as recommendationTestables } from "./derive-recommendation";

export { deriveSessionPreview } from "./derive-session-preview";
export { __testables as sessionPreviewTestables } from "./derive-session-preview";

export { deriveSessionQuality } from "./derive-session-quality";
export { __testables as sessionQualityTestables } from "./derive-session-quality";

export { deriveFocusInsights } from "./derive-focus-insights";
export { __testables as focusInsightsTestables } from "./derive-focus-insights";

export { deriveFocusStreak } from "./derive-focus-streak";
export { __testables as focusStreakTestables } from "./derive-focus-streak";

/* Empty-copy fallback for routes that import the copy table directly. */
export {
  FOCUS_EMPTY_BLANK,
  FOCUS_EMPTY_FIRST_PLAN,
  FOCUS_EMPTY_NO_HISTORY,
  FOCUS_EMPTY_ALL_CAUGHT_UP,
} from "./empty-copy";
