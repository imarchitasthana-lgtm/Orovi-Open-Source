"use client";

import type { Book } from "@/lib/api/reading";

import { BookCard } from "./book-card";

export interface BookGridProps {
  books: Book[];
}

/**
 * `<BookGrid>` — responsive grid of book cards.
 *
 * Optimized for tablet landscape (Lenovo TB-8505F) with a 3-column
 * layout at the tablet breakpoint and 4 columns on wide screens.
 */
export function BookGrid({ books }: BookGridProps) {
  return (
    <ul
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
      aria-label="Book grid"
    >
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} variant="grid" />
        </li>
      ))}
    </ul>
  );
}
