"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * `<NavSection>` — a semantic list wrapper for navigation groups.
 *
 * Renders an `<ul>` with `role="list"` so screen readers treat it as
 * a list. Consumers add `<NavItem>` children. The `aria-label` is
 * required so users know which navigation region this is.
 */
export interface NavSectionProps {
  children: ReactNode;
  label: string;
  className?: string;
}

export function NavSection({ children, label, className }: NavSectionProps) {
  return (
    <ul aria-label={label} className={cn("flex flex-col gap-1", className)}>
      {children}
    </ul>
  );
}
