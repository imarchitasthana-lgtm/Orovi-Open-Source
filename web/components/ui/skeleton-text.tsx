import { cn } from "@/lib/utils/cn";

import { Skeleton } from "./skeleton";

/**
 * `<SkeletonText>` — block of placeholder lines.
 *
 * Each line is a `<Skeleton>` with a slightly shorter width so the
 * block reads as text, not bars. Last line is shorter by default
 * unless `single` is set.
 */
export interface SkeletonTextProps {
  lines?: number;
  className?: string;
  /** When `true`, the last line is the same width as the others — useful for paragraphs. */
  evenTail?: boolean;
}

export function SkeletonText({ lines = 3, className, evenTail }: SkeletonTextProps) {
  return (
    <div className={cn("flex flex-col gap-2", className)} role="status" aria-busy="true">
      {Array.from({ length: lines }).map((_, i) => {
        const isLast = i === lines - 1 && !evenTail && lines > 1;
        const width = isLast ? "w-2/3" : "w-full";
        return <Skeleton key={i} className={cn("h-3.5", width)} />;
      })}
    </div>
  );
}
