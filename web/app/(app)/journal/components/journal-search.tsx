"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ApiErrorState } from "@/components/ui/error-states";
import { PageLoading } from "@/components/ui/loading-states";
import { SearchInput } from "@/components/ui/search-input";
import { useJournalSearch } from "@/hooks/use-journal";
import { formatDate } from "@/lib/utils/date";

interface JournalSearchProps {
  initialQuery?: string;
}

const RECENT_SEARCHES_KEY = "orovi:journal:recent-searches";
const MAX_RECENT_SEARCHES = 5;

/**
 * `<JournalSearch>` — full-text journal search with recent searches
 * and tag filters.
 *
 * Reads a starting query from the URL, searches the journal index,
 * and renders ranked hits. Snippets use `<<…>>` delimiters around
 * matching tokens; we render them as highlighted spans.
 */
export function JournalSearch({ initialQuery = "" }: JournalSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isClient, setIsClient] = useState(false);

  const { data: result, isLoading, error, refetch } = useJournalSearch(query, selectedTags);

  useEffect(() => {
    setIsClient(true);
    try {
      const raw = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.slice(0, MAX_RECENT_SEARCHES));
        }
      }
    } catch {
      // localStorage is optional; ignore parse errors.
    }
  }, []);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Persist a successful search query to recent searches.
  useEffect(() => {
    if (!result || !query.trim()) return;
    setRecentSearches((prev) => {
      const next = [query, ...prev.filter((item) => item !== query)].slice(0, MAX_RECENT_SEARCHES);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  }, [result, query]);

  const toggleTag = useCallback((tag: string) => {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  }, []);

  const clearTag = useCallback((tag: string) => {
    setSelectedTags((prev) => prev.filter((t) => t !== tag));
  }, []);

  const availableTags = useMemo(() => {
    if (!result) return [];
    const tags = new Set<string>();
    result.hits.forEach((hit) => hit.tags?.forEach((tag) => tags.add(tag)));
    return Array.from(tags).sort();
  }, [result]);

  const hasQuery = query.trim().length > 0;

  return (
    <div className="flex h-full flex-col">
      <SearchInput
        placeholder="Search your journal…"
        value={query}
        onChange={setQuery}
        onClear={() => setQuery("")}
        className="mb-4"
        aria-label="Search journal entries"
      />

      {selectedTags.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Filters:</span>
          {selectedTags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button
                type="button"
                onClick={() => clearTag(tag)}
                aria-label={`Remove ${tag} filter`}
                className="rounded-full p-0.5 hover:bg-accent"
              >
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            </Badge>
          ))}
        </div>
      ) : null}

      {!hasQuery && isClient && recentSearches.length > 0 ? (
        <div className="mb-6">
          <h3 className="mb-2 text-sm font-medium text-foreground">Recent searches</h3>
          <div className="flex flex-wrap gap-2">
            {recentSearches.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setQuery(item)}
                className="rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {isLoading ? <PageLoading label="Searching…" /> : null}

      {error && !isLoading ? <ApiErrorState error={error} onRetry={refetch} /> : null}

      {result && !isLoading ? (
        <SearchResults result={result} query={query} availableTags={availableTags} onToggleTag={toggleTag} />
      ) : null}

      {!hasQuery && !result && !isLoading ? (
        <EmptyState
          icon={Search}
          title="Search your journal"
          description="Type a word or phrase to find matching entries."
        />
      ) : null}
    </div>
  );
}

interface SearchResultsProps {
  result: {
    query: string;
    hits: Array<{
      entry_id: string;
      date: string;
      snippet: string;
      score: number;
      tags: string[] | null;
      entry_metadata: Record<string, unknown> | null;
    }>;
  };
  query: string;
  availableTags: string[];
  onToggleTag: (tag: string) => void;
}

function SearchResults({ result, availableTags, onToggleTag }: SearchResultsProps) {
  if (result.hits.length === 0) {
    return (
      <EmptyState
        icon={Search}
        title="No results"
        description={`We couldn't find any entries matching “${result.query}”.`}
      />
    );
  }

  return (
    <nav aria-label="Journal search results">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          {result.hits.length} result{result.hits.length === 1 ? "" : "s"} for “{result.query}”
        </p>
        {availableTags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted-foreground">Filter by tag:</span>
            {availableTags.slice(0, 8).map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onToggleTag(tag)}
                className="rounded-full border border-border bg-card px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                {tag}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <ul className="divide-y divide-border rounded-lg border border-border bg-card">
        {result.hits.map((hit) => (
          <li key={hit.entry_id}>
            <Link
              href={`/journal/${hit.entry_id}`}
              className="block px-4 py-4 transition-colors hover:bg-accent/50 sm:px-6"
            >
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground">{formatDate(hit.date)}</span>
                <span className="text-xs text-muted-foreground">score {hit.score.toFixed(2)}</span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                <HighlightedSnippet snippet={hit.snippet} />
              </p>
              {hit.tags && hit.tags.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1">
                  {hit.tags.map((tag) => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function HighlightedSnippet({ snippet }: { snippet: string }) {
  const parts = snippet.split(/(<<[^>]+>>)/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith("<<") && part.endsWith(">>")) {
          return (
            <mark
              key={i}
              className="rounded-sm bg-warning/20 px-0.5 font-medium text-foreground"
            >
              {part.slice(2, -2)}
            </mark>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </>
  );
}
