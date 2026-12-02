import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<Stack>` — vertical flex container with consistent gap scale.
 *
 * Use for any column of children: form rows, list cells, dialog
 * bodies. Avoid Tailwind `space-y-*` because the rule does not
 * compose cleanly with conditional children (e.g. errors).
 */
export interface StackProps extends HTMLAttributes<HTMLDivElement> {
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
}

const gapMap = {
  none: "gap-0",
  xs: "gap-1",
  sm: "gap-3",
  md: "gap-6",
  lg: "gap-10",
  xl: "gap-16",
} as const;

export function Stack({ className, gap = "md", ...props }: StackProps) {
  return <div className={cn("flex flex-col", gapMap[gap], className)} {...props} />;
}

/** `<Inline>` — horizontal flex counterpart to Stack. */
export interface InlineProps extends HTMLAttributes<HTMLDivElement> {
  gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl";
  align?: "start" | "center" | "end" | "baseline" | "stretch";
  justify?: "start" | "center" | "end" | "between" | "around";
}

const alignMap = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  baseline: "items-baseline",
  stretch: "items-stretch",
} as const;

const justifyMap = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
  around: "justify-around",
} as const;

export function Inline({
  className,
  gap = "sm",
  align = "center",
  justify,
  ...props
}: InlineProps) {
  return (
    <div className={cn("flex flex-row", gapMap[gap], alignMap[align], justify && justifyMap[justify], className)} {...props} />
  );
}
