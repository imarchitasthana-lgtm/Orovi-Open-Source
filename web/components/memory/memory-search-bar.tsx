"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils/cn";

import { deriveMemorySearch, type Memory } from "@/lib/memory";

/**
 * Memory search bar — client interactive surface.
 *
 * Calls `deriveMemorySearch` synchronously per keystroke and
 * renders the result list inline. The list shows the matched
 * fields as chips so the user understands the ranking.
 *
 * Empty query returns an empty list. The hook never sends a
 * network request — derivation is fully local + deterministic.
 */
export function MemorySearchBar({
  memories,
  className,
}: {
  memories: Memory[];
  className?: string;
}) {
  const [query, setQuery] = useState("");
  const hits = useMemo(() => deriveMemorySearch(memories, query), [memories, query]);

  return (
    <section className={cn("rounded-xl border border-border bg-card p-5 shadow-sm", className)} aria-label="Memory search">
      <label className="flex items-center gap-3 rounded-lg border border-border bg-background/60 px-3 py-2 focus-within:border-primary/60">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          placeholder="What does Orovi know about…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
          aria-label="Search memories"
        />
        {query ? (
          <button
            type="button"
            className="text-xs text-muted-foreground hover:text-foreground focus-visible:outline-none"
            onClick={() => setQuery("")}
            aria-label="Clear search"
          >
            Clear
          </button>
        ) : null}
      </label>

      <div className="mt-4">
        {query.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Try searching for{' '}
            <button
              type="button"
              onClick={() => setQuery("focus")}
              className="text-foreground underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              focus
            </button>
            ,{' '}
            <button
              type="button"
              onClick={() => setQuery("goal")}
              className="text-foreground underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              goal
            </button>
            , or{' '}
            <button
              type="button"
              onClick={() => setQuery("preference")}
              className="text-foreground underline-offset-2 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              preference
            </button>
            .
          </p>
        ) : hits.length === 0 ? (
          <p className="text-sm italic text-muted-foreground">
            No memories match "{query}". Try a different keyword.
          </p>
        ) : (
          <ul className="space-y-2" aria-label="Search results">
            {hits.map((hit) => {
              const memory = memories.find((m) => m.id === hit.memory_id);
              if (!memory) return null;
              return (
                <li
                  key={hit.memory_id}
                  className="group rounded-lg border border-border bg-background/40 p-3 transition-colors motion-safe:hover:border-primary/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium text-foreground">{memory.title}</p>
                    <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                      score {hit.score}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{hit.snippet}</p>
                  <ul className="mt-1.5 flex flex-wrap gap-1" aria-label="Matched fields">
                    {hit.matched_fields.map((field) => (
                      <li key={field}>
                        <Badge variant="outline">{field}</Badge>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
