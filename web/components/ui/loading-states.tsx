"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils/cn";

import { Skeleton } from "./skeleton";

/**
 * Unified loading-state components.
 *
 * Distinguishes between:
 *   - PageLoading: full content area replacement while a route loads.
 *   - SectionLoading: localized spinner/skeleton inside a card or panel.
 *   - SkeletonCard / SkeletonList: predictable placeholder layouts.
 *
 * Rule of use: never show a full-page spinner if the AppShell is
 * already drawn. Stream or skeleton the content area only.
 */

export interface PageLoadingProps {
  label?: string;
  description?: string;
  className?: string;
}

/** Full-page loading surface. Use in route `loading.tsx` files. */
export function PageLoading({ label = "Loading…", description, className }: PageLoadingProps) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-5 rounded-xl border border-border/60 bg-card/50 px-6 py-16 text-center",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Loader2 aria-hidden="true" className="h-8 w-8 animate-spin text-muted-foreground" />
      <div className="space-y-2">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
    </div>
  );
}

export interface SectionLoadingProps {
  label?: string;
  className?: string;
}

/** Localized section loading. Use inside a card or panel. */
export function SectionLoading({ label = "Loading section…", className }: SectionLoadingProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-center gap-2 rounded-lg border border-border bg-card py-8",
        className,
      )}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-muted-foreground" />
      {label ? <span className="text-sm text-muted-foreground">{label}</span> : null}
    </div>
  );
}

export interface SkeletonCardProps {
  /** Number of placeholder rows. */
  rows?: number;
  className?: string;
}

/** Generic card-shaped skeleton for list/grid loading. */
export function SkeletonCard({ rows = 3, className }: SkeletonCardProps) {
  return (
    <div
      className={cn("rounded-lg border border-border bg-card p-4 shadow-elevation1", className)}
      role="status"
      aria-label="Loading content"
      aria-live="polite"
      aria-busy="true"
    >
      <Skeleton className="mb-4 h-5 w-1/3" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-4 w-full" />
        ))}
      </div>
    </div>
  );
}

export interface SkeletonListProps {
  /** Number of placeholder list rows. */
  rows?: number;
  className?: string;
}

/** Generic list-shaped skeleton. */
export function SkeletonList({ rows = 4, className }: SkeletonListProps) {
  return (
    <div className={cn("space-y-2", className)} role="status" aria-label="Loading list" aria-live="polite" aria-busy="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 rounded-md border border-border p-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}
