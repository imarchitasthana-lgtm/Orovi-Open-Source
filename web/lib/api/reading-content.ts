/** Reading contracts. Never generate text and present it as a user's book. */

export interface BookChapter {
  id: string;
  title: string;
  order: number;
  markdown: string;
}

export interface BookContent {
  book_id: string;
  chapters: BookChapter[];
}

export interface BookContentInput {
  id: string;
  title: string;
}

/** Fetch the full text content for a book. */
export async function getBookContent(
  input: BookContentInput,
  signal?: AbortSignal,
): Promise<BookContent> {
  if (signal?.aborted) throw new Error("AbortError");
  return { book_id: input.id, chapters: [] };
}
