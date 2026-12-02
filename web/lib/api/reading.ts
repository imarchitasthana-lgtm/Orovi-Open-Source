import { isoDateTimeSchema } from "@/lib/validation/common";
import { z } from "zod";

import { queryKeys } from "@/lib/api/query-keys";

/** Reading contracts. Live persistence is unavailable; never seed account data. */

export const bookStatusSchema = z.enum(["want_to_read", "currently_reading", "finished"]);

export const bookFormatSchema = z.enum(["paperback", "hardcover", "ebook", "audiobook", "pdf"]);

export const bookSchema = z.object({
  id: z.string().uuid(),
  household_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  title: z.string(),
  author: z.string(),
  description: z.string().nullable(),
  cover_url: z.string().url().nullable(),
  status: bookStatusSchema,
  format: bookFormatSchema,
  total_pages: z.number().int().positive(),
  current_page: z.number().int().min(0),
  started_at: isoDateTimeSchema.nullable(),
  finished_at: isoDateTimeSchema.nullable(),
  last_opened_at: isoDateTimeSchema.nullable(),
  estimated_time_remaining_minutes: z.number().int().nullable(),
  tags: z.array(z.string()),
  metadata: z.record(z.string(), z.unknown()).nullable(),
  created_at: isoDateTimeSchema,
  updated_at: isoDateTimeSchema,
});

export type BookStatus = z.infer<typeof bookStatusSchema>;
export type BookFormat = z.infer<typeof bookFormatSchema>;
export type Book = z.infer<typeof bookSchema>;

export interface BookUpdateInput {
  title?: string;
  author?: string;
  description?: string | null;
  status?: BookStatus;
  format?: BookFormat;
  current_page?: number;
  total_pages?: number;
  cover_url?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown> | null;
  started_at?: string | null;
  finished_at?: string | null;
  last_opened_at?: string | null;
}

export interface BookCreateInput {
  title: string;
  author: string;
  description?: string | null;
  status?: BookStatus;
  format?: BookFormat;
  total_pages?: number;
  current_page?: number;
  cover_url?: string | null;
  tags?: string[];
  metadata?: Record<string, unknown> | null;
}

// Live reading persistence is unavailable. Never seed another user's library.
export async function listBooks(_signal?: AbortSignal): Promise<Book[]> {
  return [];
}
export async function getBook(_id: string, _signal?: AbortSignal): Promise<Book | null> {
  return null;
}
export async function createBook(_input: BookCreateInput, _signal?: AbortSignal): Promise<Book> {
  throw new Error("Reading is not available yet.");
}
export async function updateBook(
  _id: string,
  _input: BookUpdateInput,
  _signal?: AbortSignal,
): Promise<Book> {
  throw new Error("Reading is not available yet.");
}
export async function deleteBook(_id: string, _signal?: AbortSignal): Promise<void> {
  throw new Error("Reading is not available yet.");
}
export const booksQueryKey = queryKeys.reading.list();
export function bookDetailQueryKey(id: string) {
  return queryKeys.reading.detail(id);
}
