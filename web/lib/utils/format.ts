/**
 * Orovi — text formatters.
 *
 * Small, dependency-free helpers for everyday strings. Anything larger
 * (date math, number formatting) lives in `date.ts` / `number.ts` so
 * a developer looking for `formatRelativeTime("2 hours ago")` knows
 * exactly which file to edit.
 */

/** Truncate a string to `max` characters at a word boundary when possible. */
export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  const trimmed = value.slice(0, max);
  const lastSpace = trimmed.lastIndexOf(" ");
  return `${trimmed.slice(0, lastSpace > 0 ? lastSpace : max).trimEnd()}…`;
}

/** Pluralize with optional count-aware result. */
export function pluralize(
  count: number,
  singular: string,
  plural?: string,
): string {
  if (count === 1) return `${count} ${singular}`;
  return `${count} ${plural ?? `${singular}s`}`;
}
