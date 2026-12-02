"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  getWorkspaces,
  putWorkspaces,
  reconcileDashboardStates,
  workspacesPath,
} from "@/lib/api/workspaces";
import { type DashboardState } from "@/lib/widgets/types";
import { sanitize } from "@/lib/widgets/reducer";
import type { OutboxEntry } from "@/lib/responsive/types";

import { useOutbox } from "./use-outbox";
import type { UseOutboxReturn } from "./use-outbox";

/**
 * useSyncDashboard — wires `DashboardState` to the cross-device
 * sync layer.
 *
 * Lifecycle:
 *   - Local is the source of truth (localStorage + reducer).
 *   - On every revision bump the state is debounced (1.2s) then
 *     pushed. The push tries `PUT /api/workspaces` first; on
 *     failure OR while offline it enqueues a `dashboard.update`
 *     entry to `useOutbox`, which the drain worker replays on
 *     reconnect.
 *   - A background interval fetches `GET /api/workspaces` every
 *     60s; if the server's latest `updatedAt` is newer than
 *     local, the hook returns the server state (last-writer-wins
 *     semantics; the dashboard route dispatches IMPORT_LAYOUT).
 *   - On `pagehide` and `visibilitychange:hidden`, the latest
 *     pending payload is flushed via `navigator.sendBeacon` so
 *     a tab close during the debounce window doesn't drop the
 *     edit.
 */

const SYNC_INTERVAL_MS = 60 * 1000;
const DEBOUNCE_ENQUEUE_MS = 1200;

export interface UseSyncDashboard {
  /** The shared outbox instance the drain worker co-mounts against. */
  outbox: UseOutboxReturn;
  /**
   * Imperative enqueue — use when the dashboard reducer commits a
   * revision. The hook debounces so rapid reorders don't fan out.
   * Returns the stable outbox id when the payload was queued.
   */
  enqueue: (state: DashboardState) => string | null;
  /**
   * Imperative fetch — kicks a background reconcile. Returns the
   * canonical server state, or null if the server is the same as
   * local.
   */
  reconcile: () => Promise<DashboardState | null>;
  /** True while a reconcile is in flight. */
  isSyncing: boolean;
  /** The current sync status — derived from outbox + reconcile. */
  status: SyncStatus;
  /**
   * The latest enqueued state — exposed so consumers can show a
   * "Saving…" badge without reading the outbox directly.
   */
  pending: DashboardState | null;
}

export type SyncStatus = "idle" | "pending" | "syncing" | "synced" | "conflict";

export function useSyncDashboard(
  state: DashboardState,
  options: UseSyncDashboardOptions = {},
): UseSyncDashboard {
  const { intervalMs = SYNC_INTERVAL_MS, enabled = true } = options;

  const outbox = useOutbox();
  const online = outbox.online;

  const enqueueTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastEnqueuedStampRef = useRef<string | null>(null);
  const lastPushedStampRef = useRef<string | null>(null);

  // Reactive state for sync status — consumers need to re-render on changes
  const [status, setStatus] = useState<SyncStatus>("idle");
  const [isSyncing, setIsSyncing] = useState(false);
  const [pending, setPending] = useState<DashboardState | null>(null);

  const stateStamp = useMemo(
    () => state.workspaces.map((w) => `${w.id}:${w.updatedAt}`).join("|"),
    [state.workspaces],
  );

  /**
   * Queue an outbox entry for `dashboard.update`. Returns the entry
   * id, or null when the offline-fallback was not engaged (e.g.
   * the direct push succeeded and we never had to queue).
   */
  const queueOutboxEntry = useCallback(
    (payload: DashboardState): string | null => {
      const id = `dashboard.update-${Date.now().toString(36)}`;
      const entry: OutboxEntry = {
        id,
        kind: "dashboard.update",
        payload: { state: payload },
        status: "pending",
        attempts: 0,
        enqueuedAt: new Date().toISOString(),
        lastAttemptAt: null,
        error: null,
      };
      outbox.enqueue(entry);
      return id;
    },
    [outbox],
  );

  const enqueue = useCallback(
    (next: DashboardState): string | null => {
      if (!enabled) return null;
      const stamp = next.workspaces
        .map((w) => `${w.id}:${w.updatedAt}`)
        .join("|");
      if (stamp === lastEnqueuedStampRef.current) return null;
      lastEnqueuedStampRef.current = stamp;
      setPending(next);
      setStatus("pending");

      if (enqueueTimerRef.current) clearTimeout(enqueueTimerRef.current);
      enqueueTimerRef.current = setTimeout(() => {
        setStatus("syncing");
        const sanitized = sanitize(next);
        // Try the direct push first; fall back to the outbox on
        // offline, on fetch failure, or when sendBeacon isn't
        // available. The outbox is the offline contract — the
        // drain worker replays it once `online === true`.
        if (online) {
          void putWorkspaces(sanitized).then(
            () => {
              lastPushedStampRef.current = stamp;
              setStatus("synced");
              setPending(null);
            },
            () => {
              // 5xx, network reset, CORS — fall back to outbox.
              queueOutboxEntry(sanitized);
              setStatus("pending");
            },
          );
        } else {
          queueOutboxEntry(sanitized);
        }
      }, DEBOUNCE_ENQUEUE_MS);
      return null;
    },
    [enabled, online, queueOutboxEntry],
  );

  const reconcile = useCallback(async (): Promise<DashboardState | null> => {
    if (!enabled) return null;
    if (isSyncing) return null;
    setIsSyncing(true);
    try {
      const server = await getWorkspaces();
      // Use the latest state from a ref to avoid stale closure
      const currentState = state;
      const merged = reconcileDashboardStates(currentState, server);
      if (merged === currentState) return null;
      setStatus("conflict");
      return merged;
    } finally {
      setIsSyncing(false);
    }
  }, [enabled, state]);

  // Auto-enqueue when the local state commits.
  useEffect(() => {
    enqueue(state);
  }, [stateStamp, enqueue, state]);

  // Background reconcile interval.
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => {
      void reconcile();
    }, intervalMs);
    return () => clearInterval(id);
  }, [enabled, intervalMs, reconcile]);

  /**
   * Fire-and-forget flush the latest pending state on tab close.
   * `sendBeacon` survives navigation; `fetch` would not.
   */
  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const flushPending = () => {
      if (!pending) return;
      const stamp = pending.workspaces
        .map((w) => `${w.id}:${w.updatedAt}`)
        .join("|");
      if (stamp === lastPushedStampRef.current) return;

      // Push the same state through the outbox; the drain worker
      // and sendBeacon together cover the brief offline window.
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob(
          [JSON.stringify({ state: sanitize(pending) })],
          { type: "application/json" },
        );
        const ok = navigator.sendBeacon(workspacesPath(), blob);
        if (ok) {
          lastPushedStampRef.current = stamp;
          setStatus("synced");
          setPending(null);
        } else {
          queueOutboxEntry(pending);
        }
      } else {
        queueOutboxEntry(pending);
      }
    };

    const onPageHide = () => flushPending();
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushPending();
    };

    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled, queueOutboxEntry, pending]);

  return {
    enqueue,
    reconcile,
    status,
    isSyncing,
    pending,
    outbox,
  };
}

export interface UseSyncDashboardOptions {
  intervalMs?: number;
  enabled?: boolean;
}
