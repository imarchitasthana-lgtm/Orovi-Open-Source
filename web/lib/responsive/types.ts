/**
 * Orovi — Responsive / mobile / tablet types.
 *
 * Cross-cutting types shared by every responsive hook, component,
 * route, and deriver. Importing this file is cheap; it carries no
 * behavior — only shapes and constants.
 */

/* --------------------------------------------------------------------- *
 * Device profile (legacy 3-bucket — kept for backward compatibility)
 * --------------------------------------------------------------------- */

/**
 * Canonical device profile bucket. The app behaves differently per
 * bucket; we never branch on raw width.
 */
export type DeviceProfile = "mobile" | "tablet" | "desktop";

/**
 * Orientation is collapsed to two states because the responsive
 * reasoning only distinguishes "tall" from "wide" — three states
 * (`portrait` / `landscape` / `square`) would create workflows for
 * the wrong reason.
 */
export type Orientation = "portrait" | "landscape";

/**
 * Pointer precision is detected via `(pointer: coarse)` and tracks
 * whether the user is on a touch-first surface. Hover capability is
 * inferred separately — desktop browsers report `(hover: hover)`
 * while touch devices (including iPad with mouse) may report either.
 */
export interface PointerCapabilities {
  /** Matches `(pointer: coarse)` — finger or stylus first surface. */
  coarse: boolean;
  /** Matches `(hover: hover)` — a pointing device with a hover state. */
  canHover: boolean;
}

/**
 * Compact profile snapshot — built once per render by
 * `useDeviceProfile` and consumed by the rest of the app.
 */
export interface DeviceSnapshot {
  profile: DeviceProfile;
  orientation: Orientation;
  /**
   * Current viewport width in CSS pixels. Updated on resize, never
   * during render to keep server and client output stable.
   */
  widthPx: number;
  heightPx: number;
  pointer: PointerCapabilities;
  /** True once the hook has resolved at least one matchMedia result. */
  ready: boolean;
}

/* --------------------------------------------------------------------- *
 * Breakpoint tokens
 * --------------------------------------------------------------------- */

/**
 * Mirrors `web/tailwind.config.ts` screens. Mobile is the implicit
 * "below md" range — we never expose a mobile `min-width` query.
 *
 * Mobile:    < 1024px
 * Tablet:    ≥ 1024 and < 1280
 * Desktop:   ≥ 1280
 * Wide:      ≥ 1440
 */
export const RESPONSIVE_BREAKPOINTS = {
  mobileMaxExclusive: 1024,
  tabletMin: 1024,
  tabletMaxExclusive: 1280,
  desktopMin: 1280,
  wideMin: 1440,
} as const;

/* --------------------------------------------------------------------- *
 * Surface profile — 7-bucket adaptation axis (NEW)
 * --------------------------------------------------------------------- */

export const DEVICE_SURFACE_PROFILES = [
  "phone_small", // <360 — compact phones, low-end Androids, iPhone SE.
  "phone_large", // 360–639 — modern phones in portrait.
  "tablet_portrait", // 640–1023 AND height ≥ width.
  "tablet_landscape", // 1024–1279 AND width ≥ height.
  "laptop", // 1280–1439.
  "desktop", // 1440–1919.
  "ultrawide", // ≥1920.
] as const;

/**
 * The 7-bucket surface profile. The app reads this when it needs to
 * reason about pixel density, density-of-information, and which
 * panes can coexist. `useDeviceProfile` exposes both `profile` (the
 * 3-bucket legacy axis) and `surface` (the 7-bucket axis), so
 * callers pick the granularity they need.
 */
export type DeviceSurfaceProfile = (typeof DEVICE_SURFACE_PROFILES)[number];

export const DEVICE_SURFACE_LABEL: Record<DeviceSurfaceProfile, string> = {
  phone_small: "Compact phone",
  phone_large: "Phone",
  tablet_portrait: "Tablet (portrait)",
  tablet_landscape: "Tablet (landscape)",
  laptop: "Laptop",
  desktop: "Desktop",
  ultrawide: "Ultra-wide",
};

/**
 * Square is rare (foldables, Microsoft Surface Duo in book mode) but
 * a real input. The responsive fabric explicitly distinguishes it so
 * tablets in book mode don't fall back to portrait defaults
 * accidentally.
 */
export type Orientation2 = "portrait" | "landscape" | "square";

/* --------------------------------------------------------------------- *
 * Capability profile — input handling (NEW)
 * --------------------------------------------------------------------- */

export const CAPABILITY_PROFILES = [
  "touch_primary", // finger-first; coarse pointer; rarely canHover.
  "precision_primary", // mouse/trackpad; hover available.
  "stylus_primary", // pen-first; coarse pointer; high pressure precision.
  "hybrid", // canHover + coarse (iPad with Magic Keyboard, Surface).
] as const;

/**
 * What input mode the user is on. The fabric uses this to choose
 * between touch affordances (large targets, swipe gestures) and
 * precision affordances (hover, keyboard shortcuts).
 */
export type CapabilityProfile = (typeof CAPABILITY_PROFILES)[number];

export const CAPABILITY_PROFILE_LABEL: Record<CapabilityProfile, string> = {
  touch_primary: "Touch",
  precision_primary: "Mouse & keyboard",
  stylus_primary: "Stylus",
  hybrid: "Touch + precision",
};

/**
 * Detect the capability profile from pointer media queries. Pure —
 * used both by `usePreferredInputMode` and by derivers that score
 * the touch-vs-precision tradeoff.
 */
export interface CapabilitySnapshot {
  profile: CapabilityProfile;
  coarse: boolean;
  canHover: boolean;
  /** Matches `(any-pointer: fine)` for the rare "any pointer is fine" device. */
  anyFine: boolean;
  /** `(prefers-reduced-motion: reduce)`. */
  reducedMotion: boolean;
  /** `(display-mode: standalone)` — installed PWA. */
  standalone: boolean;
  /** `(any-hover: hover)` — at least one input supports hover. */
  anyHover: boolean;
}

/* --------------------------------------------------------------------- *
 * Adaptive shell shape (NEW)
 * --------------------------------------------------------------------- */

export const ADAPTIVE_SHELL_SHAPES = [
  "single_column", // phone portrait — vertical stack of cards.
  "two_column_compact", // phone landscape — primary +30% sidebar.
  "two_column", // tablet portrait — sidebar rail + main.
  "three_panel", // tablet landscape / laptop — sidebar + main + AI.
  "master_detail", // desktop — left rail + main + right AI panel + sub-detail.
  "command_center", // ultrawide — multi-column dashboard with side analytics.
] as const;

/**
 * How the shell lays out across its panes. Dispatchers switch the
 * shape based on (surface, orientation, capability) — never on raw
 * width, so adding a new device form-factor is a one-line change.
 */
export type AdaptiveShellShape = (typeof ADAPTIVE_SHELL_SHAPES)[number];

export const ADAPTIVE_SHELL_LABEL: Record<AdaptiveShellShape, string> = {
  single_column: "Single column",
  two_column_compact: "Two column (compact)",
  two_column: "Two column",
  three_panel: "Three panel",
  master_detail: "Master / detail",
  command_center: "Command center",
};

export const PANE_KINDS = [
  "navigation",
  "primary",
  "ai_panel",
  "sub_detail",
  "ambient_analytics",
  "command_strip",
] as const;

/**
 * The closed set of pane positions in any adaptive shell. New panes
 * must fit one of these positions; the dispatcher renders each in
 * the matching slot.
 */
export type PaneKind = (typeof PANE_KINDS)[number];

/**
 * One pane's className contract — a component implementing a pane
 * receives the kind + a cssClass + a slot reference. The dispatcher
 * uses `kind` to look up slot visibility per shape.
 */
export interface CapabilityPack {
  shape: AdaptiveShellShape;
  surface: DeviceSurfaceProfile;
  capability: CapabilityProfile;
  orientation: Orientation2;
  /** True if the pane is visible in this shape. */
  panesVisible: Record<PaneKind, boolean>;
  /** Suggested grid track for each pane (in 12-col units). */
  panesColumns: Record<PaneKind, number>;
}

/* --------------------------------------------------------------------- *
 * Capture (omni-composer)
 * --------------------------------------------------------------------- */

/**
 * The capture kinds the omni-composer can produce. Re-uses the
 * existing per-pillar composers via intent mapping, never duplicates
 * their schemas — the omni-composer classifies intent and forwards
 * to the matching pillar creator.
 */
export type CaptureKind =
  | "task"
  | "journal"
  | "note"
  | "voice"
  | "idea"
  | "reminder"
  | "photo";

/**
 * Confidence band for the capture intent classifier. Anything below
 * `strong` is shown to the user for confirmation before commit.
 */
export type CaptureConfidence = "strong" | "guessing" | "weak";

/**
 * The capture intent parser runs zero-cost classification against
 * the user input and the current context. It never persists anything
 * on its own — the composer presents the result and only commits
 * when the user approves.
 */
export interface CaptureIntent {
  kind: CaptureKind;
  confidence: CaptureConfidence;
  /**
   * Optional normalized payload — deadline ISO, estimated duration,
   * tag chips. Pillar composers consume `draft` verbatim.
   */
  draft: {
    title: string;
    notes?: string;
    deadline?: string;
    durationMinutes?: number;
    tags?: string[];
  };
  /**
   * Reasons we picked this kind — surfaced to the user in the
   * confirmation step so the classifier is explainable, not opaque.
   */
  reasons: string[];
}

/**
 * User-confirmed capture, ready to dispatch to the matching pillar
 * creator. The omni-composer renders committed captures in a thin
 * "Recent captures" tray below the form.
 */
export interface CaptureDraft {
  /** Stable id so React can key the recent-captures tray. */
  id: string;
  kind: CaptureKind;
  title: string;
  notes?: string;
  deadline?: string;
  durationMinutes?: number;
  tags?: string[];
  /** ISO timestamp bound by the omni-composer, not the parser. */
  capturedAt: string;
}

/* --------------------------------------------------------------------- *
 * Sync — outbox protocol
 * --------------------------------------------------------------------- */

/**
 * Outbox entry states. The outbox is intentionally closed-set so
 * the reducer in `web/lib/responsive/sync.ts` stays total — a
 * non-existent branch becomes a compile-time error.
 */
export type OutboxStatus =
  | "pending"
  | "syncing"
  | "synced"
  | "failed"
  | "conflict";

/**
 * What kind of write the outbox is queueing. Anything that maps to
 * a pillar API call is acceptable here; the queue is the single
 * abstraction above the per-pillar mutation layer.
 */
export type OutboxKind =
  | "task.create"
  | "task.update"
  | "journal.create"
  | "note.create"
  | "goal.update"
  | "calendar.update"
  | "dashboard.update";

/**
 * An outbox queue entry. Pillar creators enqueue on submit; the
 * drain worker consumes them in insertion order. While `synced`,
 * the entry is kept for offline visibility then pruned after the
 * retention window.
 */
export interface OutboxEntry {
  /** Stable id; prefix by kind so logs and dev tooling are scannable. */
  id: string;
  kind: OutboxKind;
  /** Free-form payload; the drain worker forwards it as the API body. */
  payload: Record<string, unknown>;
  status: OutboxStatus;
  /**
   * Attempt count — strictly increasing. The drain worker treats
   * `>=3` as a poison-pill and demotes it to `failed`.
   */
  attempts: number;
  /** First enqueue timestamp (ISO). */
  enqueuedAt: string;
  /** Last drain attempt (ISO). `null` until the worker first sees it. */
  lastAttemptAt: string | null;
  /** Set when status === "failed". Forwarded to the user-facing surfaces. */
  error: string | null;
}

/**
 * Snapshot the sync header consumes. Computed by
 * `deriveSyncBadge` so consumers never re-derive the priority.
 */
export interface SyncBadge {
  /** `online` does not imply zero pending — it only implies network. */
  network: "online" | "offline";
  /** Highest-priority state across the queue, ordered worst-first. */
  status: OutboxStatus | "idle";
  /** Number of pending entries (excludes `synced`). */
  pendingCount: number;
  /** Human-friendly status line. Always present so screens stay calm. */
  label: string;
  /** Aria-friendly expansion of the label. */
  description: string;
  /** Single accent dot color (used by `SyncStatusBadge` chrome). */
  tone: "neutral" | "info" | "warn" | "danger" | "success";
}

/* --------------------------------------------------------------------- *
 * Tablet AI panel
 * --------------------------------------------------------------------- */

/**
 * The right AI panel can be in three states. The desktop layout
 * (≥1280px) shows it persistently; tablet users can dock it open
 * or collapse it; mobile hides it entirely.
 */
export type AIPanelState = "open" | "collapsed" | "hidden";

/**
 * Pure data describing what the right AI panel renders. The
 * `TabletAIPanel` component receives this and projects it to UI;
 * the data layer is what derivers/tests can reason about.
 */
export interface AIPanelProjection {
  state: AIPanelState;
  greeting: string;
  prompts: { id: string; label: string; intent: string }[];
  /** Honest "this is the AI compiling, not the network" copy. */
  status: "idle" | "thinking" | "listening" | "drafting";
}

/* --------------------------------------------------------------------- *
 * Mobile bottom nav
 * --------------------------------------------------------------------- */

/**
 * Mobile bottom-nav destination. Kept intentionally small — five
 * fixed slots so the layout never reflows.
 */
export interface MobileNavDestination {
  id: "home" | "ai" | "tasks" | "capture" | "profile";
  label: string;
  href: string;
  iconKind: MobileNavIconKind;
  /**
   * When true, the destination acts as an action (not a
   * navigation). The bottom nav then renders it as a FAB-style
   * center button — used by `/capture`.
   */
  isAction?: boolean;
}

export type MobileNavIconKind =
  | "home"
  | "spark"
  | "check"
  | "plus"
  | "user";

/**
 * The closed set of bottom-nav destinations. Adding a sixth would
 * require a deliberate decision in the design source-of-truth,
 * not a one-file edit.
 */
export const MOBILE_NAV_DESTINATIONS: readonly MobileNavDestination[] = [
  { id: "home", label: "Home", href: "/", iconKind: "home" },
  { id: "ai", label: "AI", href: "/ai", iconKind: "spark" },
  { id: "tasks", label: "Tasks", href: "/tasks", iconKind: "check" },
  {
    id: "capture",
    label: "Capture",
    href: "/capture",
    iconKind: "plus",
    isAction: true,
  },
  { id: "profile", label: "Profile", href: "/settings", iconKind: "user" },
];
