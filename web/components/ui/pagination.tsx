import { ChevronLeft, ChevronRight, MoreHorizontal } from "lucide-react";

import { cn } from "@/lib/utils/cn";

/**
 * Orovi `<Pagination>` primitive.
 *
 * Renders a semantic `<nav>` with an `<ul>` of page items. The
 * consumer controls page state and `onPageChange`.
 */
export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
  "aria-label"?: string;
}

function getVisiblePages(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis")[] = [1];

  if (page > 4) {
    pages.push("ellipsis");
  }

  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  for (let i = start; i <= end; i++) {
    if (pages[pages.length - 1] !== i - 1 && pages[pages.length - 1] !== "ellipsis") {
      pages.push("ellipsis");
    }
    pages.push(i);
  }

  if (page < totalPages - 3) {
    pages.push("ellipsis");
  }

  if (!pages.includes(totalPages)) {
    pages.push(totalPages);
  }

  return pages;
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  className,
  "aria-label": ariaLabel = "Pagination",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const visible = getVisiblePages(page, totalPages);

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul className="flex flex-wrap items-center justify-center gap-2">
        <li>
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-background transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:cursor-not-allowed disabled:opacity-50 hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
        </li>
        {visible.map((item, idx) =>
          item === "ellipsis" ? (
            <li key={`ellipsis-${idx}`} role="presentation">
              <span className="flex h-11 w-11 items-center justify-center text-muted-foreground">
                <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
              </span>
            </li>
          ) : (
            <li key={item}>
              <button
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? "page" : undefined}
                disabled={item === page}
                onClick={() => onPageChange(item)}
                className={cn(
                  "inline-flex h-11 min-w-[44px] items-center justify-center rounded-md border px-3 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  "disabled:cursor-default disabled:opacity-100",
                  item === page
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground",
                )}
              >
                {item}
              </button>
            </li>
          ),
        )}
        <li>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            aria-label="Next page"
            className={cn(
              "inline-flex h-11 w-11 items-center justify-center rounded-md border border-border bg-background transition-colors",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:cursor-not-allowed disabled:opacity-50 hover:bg-accent hover:text-accent-foreground",
            )}
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </li>
      </ul>
    </nav>
  );
}
