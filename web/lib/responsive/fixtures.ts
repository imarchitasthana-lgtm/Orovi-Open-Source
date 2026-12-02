/**
 * Orovi — Responsive fixtures.
 *
 * Deterministic seed data for the responsive layer. Tests read
 * from here so behaviour stays stable across CI; derivers also
 * rely on these for the documentation examples.
 */

import type {
  CapabilityProfile,
  CapabilitySnapshot,
  CaptureDraft,
  CaptureIntent,
  DeviceSnapshot,
  DeviceSurfaceProfile,
  Orientation2,
  OutboxEntry,
} from "./types";

/* --------------------------------------------------------------------- *
 * Legacy 3-bucket device snapshots — the seams still consume them
 * --------------------------------------------------------------------- */

export const SAMPLE_DEVICE_MOBILE: DeviceSnapshot = {
  profile: "mobile",
  orientation: "portrait",
  widthPx: 390,
  heightPx: 844,
  pointer: { coarse: true, canHover: false },
  ready: true,
};

export const SAMPLE_DEVICE_TABLET: DeviceSnapshot = {
  profile: "tablet",
  orientation: "landscape",
  widthPx: 1180,
  heightPx: 820,
  pointer: { coarse: true, canHover: false },
  ready: true,
};

export const SAMPLE_DEVICE_DESKTOP: DeviceSnapshot = {
  profile: "desktop",
  orientation: "landscape",
  widthPx: 1440,
  heightPx: 900,
  pointer: { coarse: false, canHover: true },
  ready: true,
};

/* --------------------------------------------------------------------- *
 * 7-bucket surface fixtures — covers every DeviceSurfaceProfile
 * --------------------------------------------------------------------- */

/**
 * One canonical snapshot per surface bucket. Heights chosen against
 * real devices:
 *   - phone_small → iPhone SE / compact Android (~320dp)
 *   - phone_large → modern phones in portrait (~390dp)
 *   - tablet_portrait → iPad mini portrait ~ 744x1133
 *   - tablet_landscape → iPad Pro 11" landscape ~ 1194x834
 *   - laptop → 13" MacBook Pro 1440x900 (just over the desktop
 *     threshold)
 *   - desktop → 16" monitors 1680x1050
 *   - ultrawide → 32"+ curved displays 2560x1440
 */
export interface SurfaceFixture {
  surface: DeviceSurfaceProfile;
  orientation: Orientation2;
  widthPx: number;
  heightPx: number;
  capability: CapabilityProfile;
}

export const SAMPLE_SURFACE_FIXTURES: ReadonlyArray<SurfaceFixture> = [
  { surface: "phone_small", orientation: "portrait", widthPx: 320, heightPx: 568, capability: "touch_primary" },
  { surface: "phone_large", orientation: "portrait", widthPx: 390, heightPx: 844, capability: "touch_primary" },
  { surface: "phone_large", orientation: "landscape", widthPx: 844, heightPx: 390, capability: "touch_primary" },
  { surface: "tablet_portrait", orientation: "portrait", widthPx: 744, heightPx: 1133, capability: "touch_primary" },
  { surface: "tablet_landscape", orientation: "landscape", widthPx: 1194, heightPx: 834, capability: "touch_primary" },
  { surface: "laptop", orientation: "landscape", widthPx: 1440, heightPx: 900, capability: "precision_primary" },
  { surface: "desktop", orientation: "landscape", widthPx: 1680, heightPx: 1050, capability: "precision_primary" },
  { surface: "ultrawide", orientation: "landscape", widthPx: 2560, heightPx: 1440, capability: "precision_primary" },
];

/**
 * Capability snapshots aligned with each surface fixture. Tests can
 * pin a (surface → capability) pair without going through matchMedia.
 */
export const SAMPLE_CAPABILITY_SNAPSHOTS: Record<DeviceSurfaceProfile, CapabilitySnapshot> = {
  phone_small: {
    profile: "touch_primary",
    coarse: true,
    canHover: false,
    anyFine: false,
    anyHover: false,
    reducedMotion: false,
    standalone: false,
  },
  phone_large: {
    profile: "touch_primary",
    coarse: true,
    canHover: false,
    anyFine: false,
    anyHover: false,
    reducedMotion: false,
    standalone: false,
  },
  tablet_portrait: {
    profile: "touch_primary",
    coarse: true,
    canHover: false,
    anyFine: true,
    anyHover: false,
    reducedMotion: false,
    standalone: false,
  },
  tablet_landscape: {
    profile: "touch_primary",
    coarse: true,
    canHover: false,
    anyFine: true,
    anyHover: false,
    reducedMotion: false,
    standalone: false,
  },
  laptop: {
    profile: "precision_primary",
    coarse: false,
    canHover: true,
    anyFine: true,
    anyHover: true,
    reducedMotion: false,
    standalone: false,
  },
  desktop: {
    profile: "precision_primary",
    coarse: false,
    canHover: true,
    anyFine: true,
    anyHover: true,
    reducedMotion: false,
    standalone: false,
  },
  ultrawide: {
    profile: "precision_primary",
    coarse: false,
    canHover: true,
    anyFine: true,
    anyHover: true,
    reducedMotion: false,
    standalone: false,
  },
};

/* --------------------------------------------------------------------- *
 * Capture fixtures (existing — preserved verbatim)
 * --------------------------------------------------------------------- */

/** Sample input strings — live in the docs as well, kept here for tests. */
export const SAMPLE_CAPTURE_INPUTS = {
  task: "Finish biology chapter 5 tomorrow at 6pm.",
  journal: "Felt behind on studying today. Need to slow down a little.",
  note: "Note to self: the new gradient on the home ribbon is subtle.",
  reminder: "Remind me to call mom on Friday.",
  idea: "What if QuieterUI shipped a tiny widget for streaks?",
  ambiguous: "Try something new this weekend.",
  empty: "",
} as const;

/**
 * The expected classification for every `SAMPLE_CAPTURE_INPUTS` entry,
 * at a fixed anchor time. Tests pin behaviour to these expectations.
 */
export const SAMPLE_CAPTURE_INTENTS: Record<
  keyof typeof SAMPLE_CAPTURE_INPUTS,
  CaptureIntent
> = {
  task: {
    kind: "task",
    confidence: "strong",
    draft: {
      title: "Finish biology chapter 5 tomorrow at 6pm.",
      deadline: "2026-08-13T00:00:00.000Z",
    },
    reasons: ["Highest score went to task (60).", "Picked up a deadline phrase."],
  },
  journal: {
    kind: "journal",
    confidence: "strong",
    draft: {
      title: "Felt behind on studying today. Need to slow down a little.",
      deadline: "2026-08-12T00:00:00.000Z",
    },
    reasons: ["Highest score went to journal (25).", "Picked up a deadline phrase."],
  },
  note: {
    kind: "note",
    confidence: "strong",
    draft: {
      title: "Note to self: the new gradient on the home ribbon is subtle.",
    },
    reasons: ["Highest score went to note (20)."],
  },
  reminder: {
    kind: "task",
    confidence: "strong",
    draft: {
      title: "Remind me to call mom on Friday.",
      deadline: "2026-08-14T00:00:00.000Z",
    },
    reasons: ["Highest score went to task (36).", "Picked up a deadline phrase."],
  },
  idea: {
    kind: "idea",
    confidence: "strong",
    draft: {
      title: "What if QuieterUI shipped a tiny widget for streaks?",
    },
    reasons: ["Highest score went to idea (12)."],
  },
  ambiguous: {
    kind: "note",
    confidence: "weak",
    draft: {
      title: "Untitled capture",
    },
    reasons: ["No strong match — defaulting to a quick note."],
  },
  empty: {
    kind: "note",
    confidence: "weak",
    draft: { title: "Untitled capture" },
    reasons: ["Empty input — captured as a quick note."],
  },
};

/**
 * Three committed drafts — the omni-composer's "Recent" tray.
 * Times are pinned at the same anchor as `FIXTURE_NOW` so the
 * list is deterministic.
 */
export const SAMPLE_CAPTURE_DRAFTS: CaptureDraft[] = [
  {
    id: "cap-1",
    kind: "task",
    title: "Finish biology chapter 5",
    deadline: "2026-08-13T00:00:00.000Z",
    capturedAt: "2026-08-12T14:30:00.000Z",
  },
  {
    id: "cap-2",
    kind: "journal",
    title: "Quiet evening with the new book.",
    capturedAt: "2026-08-12T20:15:00.000Z",
  },
  {
    id: "cap-3",
    kind: "idea",
    title: "What if the dashboard had a streak ring?",
    tags: ["product"],
    capturedAt: "2026-08-12T22:05:00.000Z",
  },
];

/**
 * Five-entry outbox fixture spanning every state including the
 * poison-pill. Used by `deriveSyncBadge` tests to verify worst
 * status wins across the queue.
 */
export const SAMPLE_OUTBOX: OutboxEntry[] = [
  {
    id: "ob-1",
    kind: "task.create",
    payload: { title: "Finish biology chapter 5" },
    status: "pending",
    attempts: 0,
    enqueuedAt: "2026-08-12T14:30:00.000Z",
    lastAttemptAt: null,
    error: null,
  },
  {
    id: "ob-2",
    kind: "journal.create",
    payload: { title: "Quiet evening with the new book." },
    status: "syncing",
    attempts: 1,
    enqueuedAt: "2026-08-12T20:15:00.000Z",
    lastAttemptAt: "2026-08-12T20:15:05.000Z",
    error: null,
  },
  {
    id: "ob-3",
    kind: "note.create",
    payload: { title: "Streak ring concept" },
    status: "conflict",
    attempts: 2,
    enqueuedAt: "2026-08-12T22:05:00.000Z",
    lastAttemptAt: "2026-08-12T22:05:09.000Z",
    error: "Another device edited the same record.",
  },
  {
    id: "ob-4",
    kind: "task.create",
    payload: { title: "Call mom" },
    status: "failed",
    attempts: 3,
    enqueuedAt: "2026-08-12T18:00:00.000Z",
    lastAttemptAt: "2026-08-12T18:00:18.000Z",
    error: "Network timed out 3× — paused for human review.",
  },
  {
    id: "ob-5",
    kind: "goal.update",
    payload: { title: "Adjust milestone date" },
    status: "synced",
    attempts: 1,
    enqueuedAt: "2026-08-12T09:00:00.000Z",
    lastAttemptAt: "2026-08-12T09:00:02.000Z",
    error: null,
  },
];

/**
 * The anchor time tests use. Pinned so the deadline + duration
 * derivers stay deterministic run-to-run.
 */
export const RESPONSIVE_FIXTURE_NOW = Date.parse(
  "2026-08-12T14:30:00.000Z",
);
