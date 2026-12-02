"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { getBookContent, type BookContent } from "@/lib/api/reading-content";
import {
  bookDetailQueryKey,
  booksQueryKey,
  createBook,
  deleteBook,
  getBook,
  listBooks,
  updateBook,
  type Book,
  type BookCreateInput,
  type BookUpdateInput,
} from "@/lib/api/reading";
import { queryKeys } from "@/lib/api/query-keys";

/**
 * Orovi — reading / book query / mutation hooks.
 *
 * These hooks wrap the reading API so components share cache keys and
 * invalidation logic. Mutations optimistically update the book list
 * and detail caches for instant feedback; on failure the previous
 * state is rolled back and on settle the server truth is re-fetched.
 */

/** Fetch the authenticated principal's book library. */
export function useBooks() {
  return useQuery({
    queryKey: booksQueryKey,
    queryFn: ({ signal }) => listBooks(signal),
    staleTime: 30 * 1000,
  });
}

/** Fetch a single book by id. */
export function useBook(id: string | undefined) {
  return useQuery({
    queryKey: id ? bookDetailQueryKey(id) : ["reading", "detail", "none"],
    queryFn: ({ signal }) => {
      if (!id) throw new Error("Book id is required");
      return getBook(id, signal);
    },
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

/** Fetch the chapter content for a single book. */
export function useBookContent(id: string | undefined, title: string | undefined) {
  return useQuery({
    queryKey: id ? queryKeys.reading.content(id) : ["reading", "content", "none"],
    queryFn: ({ signal }) => {
      if (!id || !title) throw new Error("Book id and title are required");
      return getBookContent({ id, title }, signal);
    },
    enabled: Boolean(id && title),
    staleTime: 60 * 1000,
  });
}

/** Create a new book. Invalidates the book list on success. */
export function useCreateBook() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: BookCreateInput) => createBook(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: booksQueryKey });
    },
  });
}

interface UpdateBookContext {
  previousList: Book[] | undefined;
  previousDetail: Book | undefined;
}

/** Update an existing book. Optimistically updates list and detail caches. */
export function useUpdateBook(id: string | undefined) {
  const queryClient = useQueryClient();

  return useMutation<Book, Error, BookUpdateInput, UpdateBookContext>({
    mutationFn: (input) => {
      if (!id) throw new Error("Book id is required");
      return updateBook(id, input);
    },
    onMutate: async (input) => {
      if (!id) return { previousList: undefined, previousDetail: undefined };
      await queryClient.cancelQueries({ queryKey: booksQueryKey });
      await queryClient.cancelQueries({ queryKey: bookDetailQueryKey(id) });

      const previousList = queryClient.getQueryData<Book[]>(booksQueryKey);
      const previousDetail = queryClient.getQueryData<Book>(bookDetailQueryKey(id));

      if (previousList) {
        queryClient.setQueryData<Book[]>(
          booksQueryKey,
          previousList.map((book) => (book.id === id ? ({ ...book, ...input } as Book) : book)),
        );
      }

      if (previousDetail) {
        queryClient.setQueryData<Book>(bookDetailQueryKey(id), { ...previousDetail, ...input } as Book);
      }

      return { previousList, previousDetail };
    },
    onError: (_err, _input, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(booksQueryKey, context.previousList);
      }
      if (context?.previousDetail && id) {
        queryClient.setQueryData(bookDetailQueryKey(id), context.previousDetail);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: booksQueryKey });
      if (id) {
        queryClient.invalidateQueries({ queryKey: bookDetailQueryKey(id) });
      }
    },
  });
}

interface DeleteBookContext {
  previousList: Book[] | undefined;
}

/** Delete a book. Optimistically removes it from the list cache. */
export function useDeleteBook() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, string, DeleteBookContext>({
    mutationFn: (bookId) => deleteBook(bookId),
    onMutate: async (bookId) => {
      await queryClient.cancelQueries({ queryKey: booksQueryKey });
      const previousList = queryClient.getQueryData<Book[]>(booksQueryKey);
      if (previousList) {
        queryClient.setQueryData<Book[]>(
          booksQueryKey,
          previousList.filter((book) => book.id !== bookId),
        );
      }
      return { previousList };
    },
    onError: (_err, _bookId, context) => {
      if (context?.previousList) {
        queryClient.setQueryData(booksQueryKey, context.previousList);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: booksQueryKey });
    },
  });
}
