/**
 * Orovi — date helpers.
 *
 * Pure functions; no React, no DOM. The dashboard reads the user's
 * `Profile.timezone` from the principal at first paint and routes
 * display formatting through this module — keeping the conversion in
 * one place lets us swap `Intl` strategies globally.
 *
 * Orovi stores all timestamps in UTC. The frontend renders in
 * the user's `Profile.timezone` (default `America/New_York` per
 * `hub/src/orovi/infrastructure/database/models/all_models.py`).
 * Treat *any* `Date` in the dashboard as "UTC on the wire, profile
 * local on the screen".
 */

const DEFAULT_LOCALE = "en-US";

/**
 * Coerce a value the API might give us (ISO string, epoch number, or
 * `Date`) into a JS `Date`. Returns `null` for unparseable input —
 * matches the `noUncheckedIndexedAccess` style at call sites that
 * expect a `Date | null`.
 */
export function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  const asNumber = typeof value === "number" ? value : Date.parse(String(value));
  if (Number.isNaN(asNumber)) return null;
  return new Date(asNumber);
}

/** Format a date to "Jan 1, 2026" style — for list rows. */
export function formatDate(value: Date | string | number, locale = DEFAULT_LOCALE): string {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

/** Format a date with weekday, for dashboard headers. */
export function formatDateLong(value: Date | string | number, locale = DEFAULT_LOCALE): string {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(d);
}

/** Format a time-of-day, e.g. "9:30 AM". */
export function formatTime(value: Date | string | number, locale = DEFAULT_LOCALE): string {
  const d = toDate(value);
  if (!d) return "";
  return new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

/** Format an ISO-like relative ("just now", "5m ago", "2h ago"). */
export function formatRelative(
  value: Date | string | number,
  now: Date = new Date(),
  locale = DEFAULT_LOCALE,
): string {
  const d = toDate(value);
  if (!d) return "";
  const diffMs = now.getTime() - d.getTime();
  const sec = Math.round(diffMs / 1000);
  if (sec < 45) return "just now";
  if (sec < 60 * 45) return `${Math.round(sec / 60)}m ago`;
  if (sec < 60 * 60 * 24) return `${Math.round(sec / 3600)}h ago`;
  if (sec < 60 * 60 * 24 * 7) return `${Math.round(sec / 86400)}d ago`;
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(d);
}

/** Calendar grid helper — first Monday on/before a given date. */
export function startOfWeek(value: Date): Date {
  const out = new Date(value);
  out.setHours(0, 0, 0, 0);
  const day = out.getDay(); // 0 = Sun
  const offset = day === 0 ? -6 : 1 - day;
  out.setDate(out.getDate() + offset);
  return out;
}
