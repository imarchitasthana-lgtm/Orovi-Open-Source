import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Section>` — vertical rhythm wrapper.
 *
 * `density="compact"` for tab strips; "comfortable" (default) for
 * most surfaces; "relaxed" for landing-style pages.
 */
export interface SectionProps extends HTMLAttributes<HTMLElement> {
  density?: "compact" | "comfortable" | "relaxed";
  as?: "section" | "div" | "article" | "aside" | "main";
}

export function Section({
  className,
  density = "comfortable",
  as: Tag = "section",
  ...props
}: SectionProps) {
  return (
    <Tag
      className={cn(
        density === "compact" && "py-3",
        density === "comfortable" && "py-6",
        density === "relaxed" && "py-10",
        className,
      )}
      {...props}
    />
  );
}
