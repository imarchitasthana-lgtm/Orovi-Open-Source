"use client";

import { useEffect, useLayoutEffect } from "react";

/**
 * `useLayoutEffect` on the server prints a noisy warning; this hook
 * substitutes `useEffect` during SSR so React's reconciliation is
 * happy. Used by hooks whose correctness depends on running before
 * the browser paints (event-listener ref-stabilisation, portals).
 */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;
