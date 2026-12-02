import { ChevronRight, MoreHorizontal } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Breadcrumb>` primitive.
 *
 * Semantic `<nav>` + `<ol>` for secondary navigation depth. Keeps
 * the DOM minimal; items render as whatever the consumer passes
 * (Next.js `<Link>` or plain `<a>`).
 */
export interface BreadcrumbProps {
  children: ReactNode;
  className?: string;
  "aria-label"?: string;
}

export function Breadcrumb({
  children,
  className,
  "aria-label": ariaLabel = "Breadcrumb",
}: BreadcrumbProps) {
  return (
    <nav aria-label={ariaLabel} className={className}>
      <ol className="flex flex-wrap items-center gap-1.5 break-words text-sm text-muted-foreground">
        {children}
      </ol>
    </nav>
  );
}

export interface BreadcrumbItemProps {
  children: ReactNode;
  className?: string;
  isCurrent?: boolean;
}

export function BreadcrumbItem({
  children,
  className,
  isCurrent,
}: BreadcrumbItemProps) {
  return (
    <li
      className={cn(
        "inline-flex items-center gap-1.5",
        isCurrent && "font-medium text-foreground",
        className,
      )}
      aria-current={isCurrent ? "page" : undefined}
    >
      {children}
    </li>
  );
}

export function BreadcrumbSeparator({ className }: { className?: string }) {
  return (
    <li role="presentation" className={cn("text-muted-foreground/60", className)}>
      <ChevronRight aria-hidden="true" className="h-4 w-4" />
    </li>
  );
}

export function BreadcrumbEllipsis({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-9 w-9 items-center justify-center", className)}
    >
      <MoreHorizontal className="h-4 w-4" />
      <span className="sr-only">More</span>
    </span>
  );
}
