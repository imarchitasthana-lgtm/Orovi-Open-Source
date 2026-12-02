"use client";

import { useCallback } from "react";
import { useQuery } from "@tanstack/react-query";

import { queryKeys } from "@/lib/api/query-keys";
import { searchGlobal, type SearchHit } from "@/lib/api/search";
import { useAccountCollection } from "./use-account-collection";
import { useAuth } from "@/components/providers/auth-provider";

const RECENT_SEARCHES_KEY = "orovi:search:recent";
const MAX_RECENT_SEARCHES = 8;

function isSearchHit(item: unknown): item is SearchHit {
  return typeof item === "object" && item !== null &&
    typeof (item as SearchHit).id === "string" &&
    typeof (item as SearchHit).title === "string" &&
    typeof (item as SearchHit).href === "string";
}

/**
 * Query the global search index.
 *
 * The query is trimmed before being sent. An empty or whitespace-only
 * query returns no hits so the UI can surface quick actions and
 * recent searches instead.
 */
export function useSearch(query: string) {
  const { principal } = useAuth();
  const owner = principal?.profile_id;
  const trimmed = query.trim();
  return useQuery({
    queryKey: [...queryKeys.search.global(trimmed), owner],
    queryFn: ({ signal }) => searchGlobal(trimmed, { signal }),
    enabled: Boolean(owner) && trimmed.length > 0,
    staleTime: 30_000,
  });
}

/**
 * Persist and retrieve recent search selections.
 *
 * Recent selections are stored as lightweight `SearchHit` objects so
 * the palette can render them with the same presentational component
 * used for live results.
 */
export function useRecentSearches() {
  const [recent, setRecent] = useAccountCollection(RECENT_SEARCHES_KEY, isSearchHit);

  const addRecentSearch = useCallback((hit: SearchHit) => {
    setRecent((prev) => {
      const next = [hit, ...prev.filter((item) => item.id !== hit.id)].slice(0, MAX_RECENT_SEARCHES);
      return next;
    });
  }, [setRecent]);

  const removeRecentSearch = useCallback((id: string) => {
    setRecent((prev) => {
      const next = prev.filter((item) => item.id !== id);
      return next;
    });
  }, [setRecent]);

  const clearRecentSearches = useCallback(() => {
    setRecent([]);
  }, [setRecent]);

  return { recent, addRecentSearch, removeRecentSearch, clearRecentSearches };
}
