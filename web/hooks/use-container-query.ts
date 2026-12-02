"use client";

import { useEffect, useState, type RefObject } from "react";

export type ContainerBreakpoint = "xs" | "sm" | "md" | "lg";

/**
 * The closed breakpoint key set consumed by `useContainerQuery`.
 * Mirrors the Tailwind screen names but xs/sm/md/lg are pre-typed —
 * adding a new one is a one-line change.
 */
const BREAKPOINT_PX: Record<ContainerBreakpoint, number> = {
  xs: 0,
  sm: 360,
  md: 640,
  lg: 1024,
};

/**
 * `useContainerQuery` — observe a DOM element's width and return
 * the active breakpoint key. Useful for pillar-specific layouts
 * that aren't tied to the global viewport (e.g. a dashboard
 * widget inside a tablet AI panel whose width shrinks when the
 * panel collapses).
 *
 * Pattern:
 *   const cardRef = useRef<HTMLDivElement>(null);
 *   const bp = useContainerQuery(cardRef, BREAKPOINT_PX);
 *   return <div ref={cardRef}>{bp === "lg" ? <DenseView/> : <CompactView/>}</div>;
 */
export function useContainerQuery(
  ref: RefObject<HTMLElement | null>,
  breakpoints: Record<ContainerBreakpoint, number> = BREAKPOINT_PX,
): ContainerBreakpoint {
  const [active, setActive] = useState<ContainerBreakpoint>("xs");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;

    const compute = () => {
      const width = el.getBoundingClientRect().width;
      let winner: ContainerBreakpoint = "xs";
      for (const [key, px] of Object.entries(breakpoints)) {
        if (width >= px) winner = key as ContainerBreakpoint;
      }
      setActive(winner);
    };

    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, breakpoints]);

  return active;
}

export default useContainerQuery;
