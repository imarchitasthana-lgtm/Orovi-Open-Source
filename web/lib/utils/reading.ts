import type { Book, BookStatus } from "@/lib/api/reading";
import { formatRelative } from "@/lib/utils/date";

export type BookSortKey =
  | "recently_opened"
  | "title"
  | "author"
  | "progress_desc"
  | "progress_asc"
  | "finished_newest";

export interface BookFilters {
  query: string;
  /** Shelf filter. "recently_opened" is a derived UI shelf, not a stored status. */
  status: BookStatus | "all" | "recently_opened";
  sort: BookSortKey;
}

export const statusLabels: Record<BookStatus, string> = {
  want_to_read: "Want to read",
  currently_reading: "Currently reading",
  finished: "Finished",
};

export const statusBadgeVariant: Record<
  BookStatus,
  "default" | "secondary" | "outline" | "success" | "warning"
> = {
  want_to_read: "secondary",
  currently_reading: "default",
  finished: "success",
};

/** Format a book status for display. */
export function formatBookStatus(status: BookStatus): string {
  return statusLabels[status];
}

/** Calculate reading progress as a 0–100 percentage. */
export function bookProgressPercent(book: Book): number {
  if (book.total_pages <= 0) return 0;
  return Math.min(100, Math.round((book.current_page / book.total_pages) * 100));
}

/** Format a "pages remaining" or "finished" string. */
export function formatBookProgress(book: Book): string {
  if (book.status === "finished") return "Finished";
  const remaining = Math.max(0, book.total_pages - book.current_page);
  if (remaining === 0) return "Finished";
  return `${book.current_page} / ${book.total_pages} pages · ${remaining} remaining`;
}

/** Format the last-opened date for display. */
export function formatLastOpened(value: string | null | undefined): string {
  if (!value) return "Never opened";
  return `Last opened ${formatRelative(value)}`;
}

/** Format estimated time remaining, if known. */
export function formatEstimatedTimeRemaining(minutes: number | null | undefined): string | null {
  if (minutes === null || minutes === undefined) return null;
  if (minutes < 60) return `${minutes} min remaining`;
  const hours = Math.round(minutes / 60);
  return `~${hours}h remaining`;
}

/** Determine if a book was recently opened (default window: 30 days). */
export function isRecentlyOpened(book: Book, days = 30): boolean {
  if (!book.last_opened_at) return false;
  const openedAt = new Date(book.last_opened_at).getTime();
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return openedAt >= cutoff;
}

/** Filter a book list by query and shelf/status. */
export function filterBooks(books: Book[], filters: BookFilters): Book[] {
  const query = filters.query.trim().toLowerCase();
  return books.filter((book) => {
    if (query.length > 0) {
      const haystack = [book.title, book.author, book.tags.join(" ")].join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (filters.status === "recently_opened") {
      if (!isRecentlyOpened(book)) return false;
    } else if (filters.status !== "all" && book.status !== filters.status) {
      return false;
    }

    return true;
  });
}

/** Sort a book list according to a stable, predictable policy. */
export function sortBooks(books: Book[], sort: BookSortKey): Book[] {
  return [...books].sort((a, b) => {
    switch (sort) {
      case "title":
        return a.title.localeCompare(b.title);
      case "author":
        return a.author.localeCompare(b.author);
      case "progress_desc":
        return bookProgressPercent(b) - bookProgressPercent(a);
      case "progress_asc":
        return bookProgressPercent(a) - bookProgressPercent(b);
      case "finished_newest": {
        const aTime = a.finished_at ? new Date(a.finished_at).getTime() : 0;
        const bTime = b.finished_at ? new Date(b.finished_at).getTime() : 0;
        return bTime - aTime;
      }
      case "recently_opened": {
        const aTime = a.last_opened_at ? new Date(a.last_opened_at).getTime() : 0;
        const bTime = b.last_opened_at ? new Date(b.last_opened_at).getTime() : 0;
        return bTime - aTime;
      }
    }
  });
}

/** Convenience helper used by the reading library page. */
export function applyBookFilters(books: Book[], filters: BookFilters): Book[] {
  return sortBooks(filterBooks(books, filters), filters.sort);
}


