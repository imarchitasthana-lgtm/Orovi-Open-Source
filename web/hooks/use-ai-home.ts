"use client";

import { useMemo } from "react";

import { deriveAiHome, type AiHome } from "@/lib/ai/home-suggestions";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";

/**
 * `<AiHome>` aggregator — keeps the page composition small by
 * flattening real datasets into the single shape the slate of
 * components consumes.
 *
 * The function is fast enough to run on every render (≤ a few
 * hundred tasks / journal entries at typical scale). We memoize on
 * the four data references so it runs once per cache invalidation,
 * not once per parent render.
 */
export function useAiHome(args: {
  tasks: Task[] | undefined;
  journalToday: JournalEntry | undefined;
  journalRecent: JournalEntry[] | undefined;
  books: Book[] | undefined;
}): AiHome {
  return useMemo(
    () =>
      deriveAiHome({
        tasks: args.tasks ?? [],
        journalToday: args.journalToday,
        journalRecent: args.journalRecent ?? [],
        books: args.books ?? [],
      }),
    [args.tasks, args.journalToday, args.journalRecent, args.books],
  );
}
