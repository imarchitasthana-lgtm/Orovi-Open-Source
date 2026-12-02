"use client";

import { BookOpen } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export interface ReadingEmptyStateProps {
  hasFilters?: boolean;
  onClearFilters?: () => void;
}

/**
 * `<ReadingEmptyState>` — calm, encouraging empty state for the library.
 *
 * Distinguishes between "no books at all" and "no books match your
 * filters" so the user always has a clear next step.
 */
export function ReadingEmptyState({ hasFilters, onClearFilters }: ReadingEmptyStateProps) {
  if (hasFilters) {
    return (
      <EmptyState
        icon={BookOpen}
        title="No books match your filters"
        description="Try adjusting your search or status filter."
        action={
          <Button variant="outline" onClick={onClearFilters}>
            Clear filters
          </Button>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={BookOpen}
      title="Your library is empty"
      description="Books you add will appear here. Start building your personal knowledge center."
      action={
        <Button asChild>
          <Link href="/reading/new">Add a book</Link>
        </Button>
      }
    />
  );
}
