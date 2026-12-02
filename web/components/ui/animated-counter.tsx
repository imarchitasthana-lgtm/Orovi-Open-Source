import { useEffect, useRef, useState } from "react";

import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { cn } from "@/lib/utils/cn";

/**
 * `<AnimatedCounter>` — SSR-safe count-up for hero metrics.
 *
 * On first paint, the rendered value matches the prop so there's no
 * hydration mismatch. On subsequent value changes the displayed
 * number eases from the previous value to the new one over
 * `duration` milliseconds with a `cubic-bezier` ease-out curve.
 *
 * Honors `prefers-reduced-motion` (and our `[data-theme="high-contrast"]`
 * reduced-motion override): the target value snaps in instantly
 * instead of animating. The hook used (`usePrefersReducedMotion`)
 * already subscribes to the media query, so toggling the OS setting
 * mid-animation immediately short-circuits.
 */
export interface AnimatedCounterProps {
  /** Numeric value to render. Drives both the displayed digits and the animation target. */
  value: number;
  /** Animation length in milliseconds. Default 600ms. */
  duration?: number;
  /**
   * Optional formatter so callers can shape the output without
   * fighting React's number rendering (e.g. `n => n.toLocaleString()`,
   * `n => \`${n.toFixed(1)}%\` `).
   */
  format?: (n: number) => string;
  /** Accessible label override. Falls back to the formatted value. */
  ariaLabel?: string;
  className?: string;
}

export function AnimatedCounter({
  value,
  duration = 600,
  format = (n) => Math.round(n).toLocaleString(),
  ariaLabel,
  className,
}: AnimatedCounterProps) {
  const reducedMotion = usePrefersReducedMotion();
  // SSR-safe initializer: render the prop value on first paint so the
  // server-rendered HTML matches the client's first render. Subsequent
  // changes transition through `display` state below.
  const [display, setDisplay] = useState<number>(value);
  const previousValue = useRef<number>(value);

  useEffect(() => {
    if (reducedMotion) {
      previousValue.current = value;
      setDisplay(value);
      return;
    }

    const from = previousValue.current;
    const to = value;
    if (from === to) {
      return;
    }
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // ease-out cubic feels premium without overshooting; numbers
      // settle with a soft landing and never bounce past the target.
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = from + (to - from) * eased;
      setDisplay(next);
      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        previousValue.current = to;
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, duration, reducedMotion]);

  const rendered = format(display);
  return (
    <span
      // The counter reads as text; expose the underlying number to
      // assistive tech so screen-readers don't pronounce the comma
      // separators or get confused by intermediate frames.
      aria-label={ariaLabel ?? `${Math.round(value)}`}
      className={cn("tabular-nums", className)}
    >
      {rendered}
    </span>
  );
}
