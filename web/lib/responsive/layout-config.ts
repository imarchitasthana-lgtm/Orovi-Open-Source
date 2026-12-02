/**
 * Orovi — Layout config (per device).
 *
 * Single source of truth for chrome widths, panel defaults,
 * motion intensity, and copy snippets used across the responsive
 * fabric. Components read from here; nothing in the codebase
 * hardcodes a Tailwind width or motion token.
 */

import type {
  AIPanelState,
  CaptureKind,
  DeviceProfile,
  Orientation,
} from "./types";

export interface ChromeGeometry {
  /** Width of the persistent sidebar (desktop)/drawer (tablet)/0 (mobile). */
  sidebarWidthPx: number;
  /** Height of the topbar; mobile keeps it slim, desktop roomier. */
  topbarHeightPx: number;
  /** Height of the bottom nav; mobile only. */
  bottomNavHeightPx: number;
  /** Width of the right AI panel when docked open; 0 if hidden. */
  aiPanelWidthPx: number;
  /** Inner padding that frames content. */
  contentPaddingPx: number;
}

export const CHROME_GEOMETRY: Record<DeviceProfile, ChromeGeometry> = {
  mobile: {
    sidebarWidthPx: 0,
    topbarHeightPx: 56,
    bottomNavHeightPx: 64,
    aiPanelWidthPx: 0,
    contentPaddingPx: 16,
  },
  tablet: {
    sidebarWidthPx: 72,
    topbarHeightPx: 60,
    bottomNavHeightPx: 0,
    aiPanelWidthPx: 320,
    contentPaddingPx: 24,
  },
  desktop: {
    sidebarWidthPx: 256,
    topbarHeightPx: 64,
    bottomNavHeightPx: 0,
    aiPanelWidthPx: 360,
    contentPaddingPx: 32,
  },
};

/**
 * Motion intensity ladder. Mobile reduces motion so battery and
 * stillness don't fight each other; tablet keeps the in-between; desktop
 * gets the full show.
 */
export interface MotionIntensity {
  /** Slide-up entrances — duration in ms. */
  enterMs: number;
  /** Stagger between sibling entrances. */
  staggerMs: number;
  /** Whether ambient drift animations are enabled. */
  ambient: boolean;
  /** Whether the orb breathes. */
  orbBreathes: boolean;
}

export const MOTION_INTENSITY: Record<DeviceProfile, MotionIntensity> = {
  mobile: { enterMs: 180, staggerMs: 24, ambient: false, orbBreathes: false },
  tablet: { enterMs: 220, staggerMs: 32, ambient: true, orbBreathes: true },
  desktop: { enterMs: 240, staggerMs: 36, ambient: true, orbBreathes: true },
};

/**
 * Right AI panel default state per device. Mobile never shows the
 * panel — the omni capture sheet + bottom nav carry those duties.
 */
export const AI_PANEL_DEFAULT_STATE: Record<
  DeviceProfile,
  AIPanelState
> = {
  mobile: "hidden",
  tablet: "collapsed",
  desktop: "open",
};

/**
 * Touch-target minimum size, in CSS pixels. Mobile gets the full
 * 44dp HIG guidance; tablet lanes can shrink slightly because the
 * user has more pixels and a stylus; desktop rounds to 32 for
 * dense interfaces.
 */
export const TOUCH_TARGET_MIN_PX: Record<DeviceProfile, number> = {
  mobile: 44,
  tablet: 40,
  desktop: 32,
};

/**
 * Capture-composer copy. The strings here are short enough to
 * render without truncation on a 320px-wide viewport.
 */
export const CAPTURE_KIND_COPY: Record<
  CaptureKind,
  { label: string; hint: string }
> = {
  task: {
    label: "Task",
    hint: "A thing to do — pickup a deadline in seconds.",
  },
  journal: {
    label: "Reflection",
    hint: "Long-form thinking Orovi will remember.",
  },
  note: {
    label: "Note",
    hint: "A reference, idea, or paragraph to keep.",
  },
  voice: {
    label: "Voice",
    hint: "Speak a thought; Orovi transcribes it.",
  },
  idea: {
    label: "Spark",
    hint: "Half-formed. Orovi will keep it warm.",
  },
  reminder: {
    label: "Reminder",
    hint: "A nudge Orovi should remember to send.",
  },
  photo: {
    label: "Photo",
    hint: "Snap a thing and tag a thought to it.",
  },
};

/* --------------------------------------------------------------------- *
 * Convenience selectors
 * --------------------------------------------------------------------- */

/**
 * Pull motion settings for a (profile, orientation, reducedMotion)
 * triple. When reduced motion is requested, durations shrink to
 * a bare-minimum 0ms (effectively no animation) but stagger is
 * preserved so layout still reads as sequential.
 */
export function pickMotion(
  profile: DeviceProfile,
  orientation: Orientation,
  reducedMotion: boolean,
): MotionIntensity {
  const base = MOTION_INTENSITY[profile];
  if (!reducedMotion) {
    return orientation === "landscape" && profile !== "mobile"
      ? { ...base, enterMs: base.enterMs + 20 }
      : base;
  }
  return { ...base, enterMs: 0, ambient: false, orbBreathes: false };
}
