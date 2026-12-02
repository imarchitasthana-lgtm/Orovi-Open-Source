/**
 * Orovi — lightweight localStorage helpers.
 *
 * All hooks that persist client-side state should use these helpers so
 * storage handling stays consistent, testable, and safe in environments
 * where `localStorage` is unavailable (SSR, private mode, etc.).
 */

export function readStored<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeStored<T>(key: string, items: T[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage errors (e.g. private mode, quota exceeded).
  }
}
