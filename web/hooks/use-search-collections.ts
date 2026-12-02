"use client";

import { useCallback } from "react";

import type { SearchHit, QuickAction } from "@/lib/api/search";
import { useAccountCollection } from "./use-account-collection";

/**
 * Search collections — local, real-user data only.
 *
 * Every collection here is derived from the caller's own actions
 * (opened results, pinned results, executed commands) persisted in
 * localStorage. Nothing is seeded from a backend-shaped mock: the old
 * module prefilled Pinned/Frequent with invented hits so the palette
 * looked populated, which is exactly the fake-data behaviour this
 * file no longer has. Pinned hits are stored as full hit objects, so
 * they survive without a backend "get by id" round-trip.
 */

const PINNED_KEY = "orovi:search:pinned";
const HISTORY_KEY = "orovi:search:history";
const COMMANDS_KEY = "orovi:search:commands";
const MAX_PINNED = 10;
const MAX_HISTORY = 20;
const MAX_COMMANDS = 10;

function isQuickAction(value: unknown): value is QuickAction {
  return typeof value === "object" && value !== null &&
    typeof (value as QuickAction).id === "string" &&
    typeof (value as QuickAction).label === "string";
}

function isSearchHit(value: unknown): value is SearchHit {
  if (typeof value !== "object" || value === null) return false;
  const hit = value as Partial<SearchHit>;
  return (
    typeof hit.id === "string" &&
    typeof hit.title === "string" &&
    typeof hit.href === "string" &&
    typeof hit.category === "string"
  );
}

/** Pinned results — items the user explicitly pinned from live search. */
export function usePinnedResults() {
  const [pinned, setPinned] = useAccountCollection(PINNED_KEY, isSearchHit);

  const pin = useCallback((hit: SearchHit) => {
    setPinned((prev) => {
      const next = [hit, ...prev.filter((item) => item.id !== hit.id)].slice(0, MAX_PINNED);
      return next;
    });
  }, [setPinned]);

  const unpin = useCallback((id: string) => {
    setPinned((prev) => {
      const next = prev.filter((item) => item.id !== id);
      return next;
    });
  }, [setPinned]);

  return {
    pinned,
    pin,
    unpin,
    isPinned: (id: string) => pinned.some((item) => item.id === id),
  };
}

/** Full search history (selected hits). */
export function useSearchHistory() {
  const [history, setHistory] = useAccountCollection(HISTORY_KEY, isSearchHit);

  const addToHistory = useCallback((hit: SearchHit) => {
    setHistory((prev) => {
      const next = [hit, ...prev.filter((item) => item.id !== hit.id)].slice(0, MAX_HISTORY);
      return next;
    });
  }, [setHistory]);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, [setHistory]);

  return { history, addToHistory, clearHistory };
}

/** Recent commands (quick actions) executed from the palette. */
export function useRecentCommands() {
  const [commands, setCommands] = useAccountCollection(COMMANDS_KEY, isQuickAction);

  const addCommand = useCallback((command: QuickAction) => {
    setCommands((prev) => {
      const next = [command, ...prev.filter((item) => item.id !== command.id)].slice(
        0,
        MAX_COMMANDS,
      );
      return next;
    });
  }, [setCommands]);

  const clearCommands = useCallback(() => {
    setCommands([]);
  }, [setCommands]);

  return { commands, addCommand, clearCommands };
}
