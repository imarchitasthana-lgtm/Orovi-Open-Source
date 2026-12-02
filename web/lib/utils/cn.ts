import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Orovi — class-name joiner.
 *
 * Combines `clsx` (conditional class names, e.g. `cn("a", { b: true, c: false })`)
 * with `tailwind-merge` (resolves conflicting Tailwind utilities so the
 * last-class-wins rule applies inside one `className`).
 *
 * Every UI primitive uses `cn(...)` rather than template literals so:
 *   1. Caller-supplied `className` props merge cleanly with internal ones.
 *   2. A consumer can override `bg-background` with `bg-card` without
 *      ordering gymnastics.
 *   3. Boolean ternaries do not leak into the rendered DOM as `false` /
 *      `undefined` strings.
 *
 * Inline-only; never exported via React Server Components `use client`.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
