import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Grid>` — responsive CSS-grid wrapper.
 *
 * `cols` is a tuple of `[sm, md, lg]` (mobile → tablet → desktop)
 * column counts. Defaults to a single-column stack on phones.
 *
 * Column counts are mapped through a static lookup so Tailwind's
 * JIT compiler can detect the classes. Dynamic `grid-cols-${n}`
 * strings are avoided — they break purging and bloat bundles.
 */
export interface GridProps extends HTMLAttributes<HTMLDivElement> {
  cols?: readonly [number, number, number];
  gap?: "sm" | "md" | "lg" | "none";
}

const gapMap = {
  none: "gap-0",
  sm: "gap-3",
  md: "gap-6",
  lg: "gap-10",
} as const;

const colMap = {
  1: "grid-cols-1",
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
  5: "grid-cols-5",
  6: "grid-cols-6",
  7: "grid-cols-7",
  8: "grid-cols-8",
  9: "grid-cols-9",
  10: "grid-cols-10",
  11: "grid-cols-11",
  12: "grid-cols-12",
} as const;

export function Grid({ className, cols = [1, 2, 3], gap = "md", ...props }: GridProps) {
  const [sm, md, lg] = cols;
  const smClass = colMap[sm as keyof typeof colMap] ?? colMap[1];
  const mdClass = colMap[md as keyof typeof colMap] ?? smClass;
  const lgClass = colMap[lg as keyof typeof colMap] ?? mdClass;

  return (
    <div
      className={cn(
        "grid",
        smClass,
        sm !== md && `md:${mdClass}`,
        md !== lg && `lg:${lgClass}`,
        gapMap[gap],
        className,
      )}
      {...props}
    />
  );
}
