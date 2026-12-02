"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Local-storage-backed `useState`.
 *
 * Hydrates from `localStorage` on mount, listens for cross-tab updates
 * (storage events), and writes back on every change. SSR-safe: when
 * `window` is absent the value is in-memory only.
 */
export function useLocalStorage<T>(
  key: string,
  initial: T | (() => T),
): [T, (next: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    if (typeof window === "undefined") {
      return typeof initial === "function" ? (initial as () => T)() : initial;
    }
    try {
      const stored = window.localStorage.getItem(key);
      if (stored === null) {
        return typeof initial === "function" ? (initial as () => T)() : initial;
      }
      return JSON.parse(stored) as T;
    } catch {
      return typeof initial === "function" ? (initial as () => T)() : initial;
    }
  });

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
        if (typeof window !== "undefined") {
          try {
            window.localStorage.setItem(key, JSON.stringify(resolved));
          } catch {
            /* quota or disabled storage — keep state in memory. */
          }
        }
        return resolved;
      });
    },
    [key],
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key || e.newValue === null) return;
      try {
        setValue(JSON.parse(e.newValue) as T);
      } catch {
        /* malformed value from another tab — keep current state. */
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [key]);

  return [value, set];
}
