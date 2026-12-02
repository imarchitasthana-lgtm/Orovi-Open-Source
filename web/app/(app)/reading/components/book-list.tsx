"use client";

import type { Book } from "@/lib/api/reading";

import { BookCard } from "./book-card";

export interface BookListProps {
  books: Book[];
}

/**
 * `<BookList>` — stacked list of book cards.
 *
 * Reuses `<BookCard variant="list">` for a denser, row-oriented layout
 * suitable for long collections where scan-ability matters more than
 * visual browsing.
 */
export function BookList({ books }: BookListProps) {
  return (
    <ul className="space-y-3" aria-label="Book list">
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} variant="list" />
        </li>
      ))}
    </ul>
  );
}
