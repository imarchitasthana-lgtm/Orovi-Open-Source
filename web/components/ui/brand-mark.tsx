import type { SVGProps } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi logomark — an ascending broken line (low → high inflection)
 * with a single teal accent dot at the turning point.
 *
 * Stroke colour is `currentColor` so the line works on any surface —
 * pass `text-foreground` (calm neutral) for chrome, or any colour that
 * reads against the parent background. The accent dot is always the
 * brand teal (`var(--primary)`) so a single chromatic mark stays the
 * one place teal appears, even here.
 *
 * Stroke-width is in the 1024-unit viewBox so the line reads from a
 * 16 px favicon up to a 512 px app icon without re-sampling. Keep
 * the viewBox at 1024 to preserve the geometry.
 */
export interface BrandMarkProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  size?: number;
}

export function BrandMark({ className, size = 32, ...props }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 1024 1024"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      {...props}
    >
      {/* Ascending line: low → bend → high. Stroke colour is
       *  controlled by the parent so the chrome doesn't tint green. */}
      <path
        d="M300 700 L500 370 L585 505 L720 300"
        fill="none"
        stroke="currentColor"
        strokeWidth={54}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Accent dot at the turning point. Always teal. */}
      <circle cx={585} cy={505} r={34} fill="var(--primary)" />
    </svg>
  );
}
