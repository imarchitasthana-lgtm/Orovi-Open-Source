/**
 * Orovi — Trust Center public constants.
 *
 * Shared between fixtures, derivers, components, and tests.
 */

import { TRUST_FIXTURE_NOW as _TFN } from "./types";

export {
  AI_ACCESS_AUDIENCES,
  AI_ACCESS_AUDIENCE_LABEL,
  AI_PERMISSION_ACTIONS,
  AI_PERMISSION_ACTION_DESCRIPTION,
  AI_PERMISSION_ACTION_LABEL,
  AI_PROFILE_KIND_DESCRIPTION,
  AI_PROFILE_KIND_LABEL,
  AI_PROFILE_KINDS,
  CONNECTED_APP_SCOPE_LABEL,
  CONNECTED_APP_SCOPES,
  CONNECTED_APP_STATUS_LABEL,
  CONNECTED_APP_STATUSES,
  DATA_CATEGORIES,
  DATA_CATEGORY_LABEL,
  DATA_CATEGORY_ONE_LINE,
  DELETION_CONFIRMATION_PHRASE,
  DELETION_KIND_LABEL,
  DELETION_KINDS,
  DELETION_RINGS,
  DELETION_COOLDOWN_HOURS,
  DELETION_UNDO_WINDOW_HOURS,
  EXPORT_FORMATS,
  EXPORT_FORMATS_BY_CATEGORY,
  EXPORT_FORMAT_LABEL,
  EXPORT_STRATEGY_LABEL,
  MEMORY_PII_SENSITIVITIES,
  MEMORY_PII_SENSITIVITY_LABEL,
  MEMORY_TRANSPARENCY_STATUSES,
  SECURITY_EVENT_KIND_LABEL,
  SECURITY_EVENT_KINDS,
  SECURITY_EVENT_SEVERITIES,
  SECURITY_EVENT_SEVERITY_LABEL,
  SESSION_KINDS,
  STORAGE_LOCATIONS,
  STORAGE_LOCATION_LABEL,
  STORAGE_LOCATION_ONE_LINE,
  TRUST_EMPTY_VARIANTS,
  TRUST_EMPTY_VARIANT_LABEL,
  TRUST_FIXTURE_NOW,
} from "./types";

/**
 * Local re-export of the time anchor so derivers can compute
 * relative offsets against the canonical instant.
 */
export const TRUST_FIXTURE_NOW_LOCAL = _TFN;

/* ----------------------------------------------------------------- */
/* Math anchors — shared across derivers + components                 */
/* ----------------------------------------------------------------- */

/** Approximate bytes-per-word used for "about X" rounding. */
export const BYTES_PER_WORD_ESTIMATE = 6;

/** Approximate bytes per text record baseline. */
export const BYTES_PER_RECORD_BASELINE = 256;

/** Free tier memory visibility cap (premium user usually gets 500). */
export const FREE_MEMORY_VISIBILITY_CAP = 200;

/** Default memory visibility cap. */
export const DEFAULT_MEMORY_VISIBILITY_CAP = 200;

/** Time horizon for the security events log. */
export const SECURITY_EVENT_WINDOW_DAYS = 90;

/** Cool-off window for destructive operations. */
export const DELETION_COOLDOWN_HOURS_MIN = 24;

/** Hard cap on the cool-off window (max 72h). */
export const DELETION_COOLDOWN_HOURS_MAX = 72;

/** Memory retention horizon (free tier). */
export const MEMORY_RETENTION_DAYS = 365;

/** Per-tier encode compensation (encrypted > plain). */
export const ENCRYPTION_OVERHEAD_RATIO = 1.18;

/* ----------------------------------------------------------------- */
/* Helpers                                                            */
/* ----------------------------------------------------------------- */

/** Map bytes to a rounded "about X" label (never exact bytes). */
export function bytesToSizeLabel(bytes: number): string {
  if (bytes < 1024) return `about ${Math.max(1, Math.round(bytes))} bytes`;
  if (bytes < 1024 * 1024) return `about ${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `about ${Math.round(bytes / (1024 * 1024))} MB`;
  return `about ${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/** Map a count to a quiet label. */
export function countToLabel(n: number, singular: string, plural?: string): string {
  const word = plural ?? `${singular}s`;
  if (n === 0) return `No ${word}`;
  if (n === 1) return `1 ${singular}`;
  return `${n} ${word}`;
}

/** Map a timestamp ISO => "X ago" hint. */
const MS_PER_MIN = 60 * 1000;
const MS_PER_HOUR = 60 * MS_PER_MIN;
const MS_PER_DAY = 24 * MS_PER_HOUR;

export function timeAgo(now: Date, iso: string): string {
  const delta = now.getTime() - Date.parse(iso);
  if (Number.isNaN(delta) || delta < 0) return "just now";
  if (delta < MS_PER_MIN) return `less than a minute ago`;
  if (delta < MS_PER_HOUR) return `${Math.max(1, Math.round(delta / MS_PER_MIN))} minutes ago`;
  if (delta < MS_PER_DAY) return `${Math.round(delta / MS_PER_HOUR)} hours ago`;
  return `${Math.round(delta / MS_PER_DAY)} days ago`;
}

/**
 * "isDestructiveDeletionRing" helper since some derivers want to
 * gate consequences by ring. Mirrors the Automation 3-ring model.
 */
export function isDestructiveRing(ring: import("./types").DeletionRing): boolean {
  return ring === "destructive";
}

/* ----------------------------------------------------------------- */
/* Deterministic ID generator                                          */
/* ----------------------------------------------------------------- */

let _counter = 0;
export function nextTrustId(prefix: string): string {
  _counter += 1;
  return `${prefix}-${_counter.toString(36)}`;
}
export function resetTrustIdCounter(): void {
  _counter = 0;
}

/* ----------------------------------------------------------------- */
/* Hexagonal safe-export choice resolver                                */
/* ----------------------------------------------------------------- */

/** Default `ExportPlan` choices for the "curated" strategy. */
export function safeCuratedChoices(): import("./types").ExportChoice[] {
  return [
    { category: "tasks", formats: ["json", "csv"], enabled: true },
    { category: "goals", formats: ["json", "markdown"], enabled: true },
    { category: "journal", formats: ["markdown", "json"], enabled: true },
    { category: "knowledge", formats: ["markdown", "json"], enabled: true },
    { category: "memories", formats: ["json"], enabled: true },
    { category: "projects", formats: ["json", "markdown"], enabled: false },
    { category: "files", formats: ["json"], enabled: false },
    { category: "ai_interactions", formats: ["json", "markdown"], enabled: true },
  ];
}
