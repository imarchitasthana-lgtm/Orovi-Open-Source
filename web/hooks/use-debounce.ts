"use client";

import { useEffect, useState } from "react";

/**
 * Debounce a value — returns `value` if it has not changed within
 * the last `delay` ms. Use cases:
 *   - Journal autosave coalescing
 *   - Search inputs that hit `/journal/search?q=`
 *   - Any prop that drives a network call
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
