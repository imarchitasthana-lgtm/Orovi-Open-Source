"use client";

import { useEffect, useState } from "react";

/**
 * Returns `false` during SSR and the very first render, then `true`
 * for the rest of the component's lifetime. Use this to gate code
 * that depends on `window` / `localStorage` / hydrated state — for
 * example, motion that mounts only client-side and would otherwise
 * flash on hydration.
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}
