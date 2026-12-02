"use client";

import { readPrincipal } from "@/lib/auth/session";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  deriveSyncBadge,
  outboxReducer,
  type OutboxAction,
  type OutboxEntry,
  type SyncBadge,
} from "@/lib/responsive";

/**
 * `useOutbox` — client-side queue for pillar mutations that need to
 * survive offline states.
 *
 * Behaviour:
 *   - Maintains a list of `OutboxEntry` in state and a shadow copy
 *     in `localStorage` so a refresh doesn't lose pending work.
 *   - Calls `enqueue` from anywhere in the app; the reducer is the
 *     single transition function so we never end up with two
 *     inconsistent copies.
 *   - Projects the queue through `deriveSyncBadge` so consumers
 *     never re-compute the priority ranking.
 *
 * The drain worker (a future turn) will own the actual fetch
 * lifecycle. For Phase 1 this hook hands the user the data; we keep
 * the surface small and total.
 */

const STORAGE_KEY = "orovi.outbox.v1";
const MAX_BUFFER_ENTRIES = 50;

export interface UseOutboxReturn {
  /** The latest sync badge — recomputed on every state change. */
  badge: SyncBadge;
  /** Queue snapshot — never includes pruned (post-idle) entries. */
  entries: OutboxEntry[];
  /** True when the underlying store has hydrated at least once. */
  hydrated: boolean;
  /** Online status — mirrors `navigator.onLine` + window events. */
  online: boolean;
  /** Append a new entry to the queue. */
  enqueue: (entry: OutboxEntry) => void;
  /** Dispatch an action against a single entry. */
  dispatch: (action: OutboxAction) => void;
  /** Redirect the user to the failures review page. */
  openFailures: () => void;
}

/**
 * Empty initial state. SSR renders always get this so the badge
 * placeholder reads consistently on server + client first paint.
 */
export function useOutbox(): UseOutboxReturn {
  const [storageKey] = useState(() => {
    const profileId = readPrincipal()?.profile_id;
    return profileId ? `${STORAGE_KEY}:${profileId}` : STORAGE_KEY;
  });
  const [entries, setEntries] = useState<OutboxEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [online, setOnline] = useState(true);

  /** Hydrate from localStorage and subscribe to online/offline events. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnline(navigator.onLine);
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as OutboxEntry[];
        if (Array.isArray(parsed)) {
          // Filter out synced entries older than 1 minute; we don't
          // want to render "synced" ghosts that confuse users.
          const cutoff = Date.now() - 60_000;
          const fresh = parsed.filter((e) => {
            if (e.status !== "synced") return true;
            const last = Date.parse(e.lastAttemptAt ?? e.enqueuedAt);
            return Number.isFinite(last) ? last > cutoff : true;
          });
          setEntries(fresh);
        }
      }
    } catch {
      // Storage corruption is recoverable — keep the empty queue.
    }
    setHydrated(true);

    const onUp = () => setOnline(true);
    const onDown = () => setOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, [storageKey]);

  /** Persist on every change after hydration. */
  useEffect(() => {
    if (!hydrated || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(entries));
    } catch {
      /* storage pressure — ignore until next save */
    }
  }, [entries, hydrated, storageKey]);

  const enqueue = useCallback((entry: OutboxEntry) => {
    setEntries((prev) => {
      if (prev.some((e) => e.id === entry.id)) return prev;
      const next = [...prev, entry];
      return next.length > MAX_BUFFER_ENTRIES ? next.splice(-MAX_BUFFER_ENTRIES) : next;
    });
  }, []);

  const dispatch = useCallback((action: OutboxAction) => {
    setEntries((prev) => {
      const next = [...prev];
      if (action.type === "ENQUEUE") {
        if (!next.some((e) => e.id === action.entry.id)) {
          next.push(action.entry);
        }
        return next.length > MAX_BUFFER_ENTRIES ? next.splice(-MAX_BUFFER_ENTRIES) : next;
      }
      const idx = next.findIndex((e) => e.id === action.id);
      if (idx === -1) return prev;
      next[idx] = outboxReducer(next[idx]!, action);
      return next;
    });
  }, []);

  const openFailures = useCallback(() => {
    if (typeof window === "undefined") return;
    window.location.assign("/settings?section=sync");
  }, []);

  const badge = useMemo<SyncBadge>(() => deriveSyncBadge({ online, entries }), [online, entries]);

  return {
    badge,
    entries,
    hydrated,
    online,
    enqueue,
    dispatch,
    openFailures,
  };
}
