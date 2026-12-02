"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";

import {
  POISON_PILL_ATTEMPTS,
  defaultDispatcher,
  isEligible,
  type Dispatcher,
} from "@/lib/responsive/drain";
import type { OutboxEntry } from "@/lib/responsive/types";

import type { UseOutboxReturn } from "./use-outbox";

/**
 * useOutboxDrain — the orchestration hook that consumes the pure
 * helpers in `@/lib/responsive/drain.ts`.
 *
 * Lifecycle:
 *   - On mount, fires the first tick so any pending entries that
 *     survived a refresh get a chance.
 *   - Re-fires on each `outbox.entries` change (new enqueue or a
 *     reset).
 *   - Re-fires on the `online` transition `false → true` so a long
 *     reconnect picks up immediately instead of waiting for the
 *     interval.
 *   - Re-fires every `intervalMs` as a safety net for entries whose
 *     backoff window expires without any other trigger.
 *
 * Concurrency:
 *   - Per-entry in-flight tracking via a `Set<string>` so a second
 *     tick won't double-fire the same id.
 *   - Hard cap of `maxConcurrent` simultaneous fetches so a queue
 *     of 50 pending items doesn't fan out into 50 fetches at once.
 *
 * Fail policy:
 *   - `retry: true` from the dispatcher → ATTEMPT_FAIL (existing path
 *     demotes after POISON_PILL_ATTEMPTS = 6).
 *   - `retry: false` → MARK_FAILED (permanent, no retry).
 *   - Errors thrown synchronously by the dispatcher → catch + Fail
 *     with classifyRetry-equivalent behaviour.
 */

export interface UseOutboxDrainOptions {
  intervalMs?: number;
  maxConcurrent?: number;
  dispatcher?: Dispatcher;
  enabled?: boolean;
}

export interface UseOutboxDrainReturn {
  /** Force a drain tick — useful for a "Retry now" button. */
  tick: () => void;
  /** Number of entries currently being dispatched. */
  inFlight: number;
}

const POLL_INTERVAL_MS = 30_000;
const MAX_CONCURRENT = 3;

export function useOutboxDrain(
  outbox: UseOutboxReturn,
  options: UseOutboxDrainOptions = {},
): UseOutboxDrainReturn {
  const {
    intervalMs = POLL_INTERVAL_MS,
    maxConcurrent = MAX_CONCURRENT,
    dispatcher = defaultDispatcher,
    enabled = true,
  } = options;

  const inFlightRef = useRef<Set<string>>(new Set());
  const wasOnlineRef = useRef<boolean>(outbox.online);
  // Tick counter — we use this to force a re-render when the
  // consumer calls `tick()` so the `inFlight` count surfaces.
  const [tickCount, forceTick] = useReducer((x: number) => x + 1, 0);

  /**
   * Walk the queue, pick eligible entries up to the concurrency
   * cap, dispatch each through the worker. Returns the number of
   * new attempts started.
   */
  const tick = useCallback((): void => {
    if (!enabled || !outbox.hydrated) return;
    if (!outbox.online) return;
    const free = Math.max(0, maxConcurrent - inFlightRef.current.size);
    if (free === 0) return;
    const eligible = outbox.entries.filter(isEligible);
    if (eligible.length === 0) return;
    for (const entry of eligible.slice(0, free)) {
      void attemptEntry(entry, dispatcher, outbox, inFlightRef, forceTick);
    }
  }, [enabled, outbox, dispatcher, maxConcurrent]);

  // Re-tick whenever the entries snapshot or online state changes.
  // Using `outbox` (not `outbox.entries`) is fine — useOutbox returns
  // a new object reference on every state update, so the effect
  // re-runs whenever any outbox field flips.
  useEffect(() => {
    tick();
  }, [tick]);

  // Online-regain trigger.
  useEffect(() => {
    if (!outbox.hydrated) return;
    if (outbox.online && !wasOnlineRef.current) {
      tick();
    }
    wasOnlineRef.current = outbox.online;
  }, [outbox.online, outbox.hydrated, tick]);

  // Periodic safety poll — covers entries whose backoff window
  // expires without any other trigger firing.
  useEffect(() => {
    if (!enabled || !outbox.hydrated) return;
    const id = setInterval(tick, intervalMs);
    return () => clearInterval(id);
  }, [enabled, outbox.hydrated, intervalMs, tick]);

  return {
    tick,
    inFlight: inFlightRef.current.size,
  };
}

async function attemptEntry(
  entry: OutboxEntry,
  dispatcher: Dispatcher,
  outbox: UseOutboxReturn,
  inFlight: React.MutableRefObject<Set<string>>,
  force: () => void,
): Promise<void> {
  if (inFlight.current.has(entry.id)) return;
  inFlight.current.add(entry.id);
  force(); // surface inFlight count immediately
  try {
    const startTs = new Date().toISOString();
    outbox.dispatch({ type: "ATTEMPT_START", id: entry.id, ts: startTs });

    let result: Awaited<ReturnType<Dispatcher>>;
    try {
      result = await dispatcher(entry.kind, entry.payload, entry.id);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      result = { ok: false, retry: true, error: message };
    }

    const finishTs = new Date().toISOString();
    // The entry might have been mutated by other dispatches in
    // between — read the latest copy through the reducer input so
    // we use the freshly-bumped attempts count from ATTEMPT_START.
    const latest = outbox.entries.find((e) => e.id === entry.id) ?? entry;
    if (result.ok) {
      outbox.dispatch({ type: "ATTEMPT_SUCCESS", id: entry.id, ts: finishTs });
      return;
    }
    if (!result.retry || latest.attempts >= POISON_PILL_ATTEMPTS) {
      outbox.dispatch({
        type: "MARK_FAILED",
        id: entry.id,
        ts: finishTs,
        error: result.error,
      });
    } else {
      outbox.dispatch({
        type: "ATTEMPT_FAIL",
        id: entry.id,
        ts: finishTs,
        error: result.error,
      });
    }
  } finally {
    inFlight.current.delete(entry.id);
    force(); // surface updated inFlight count
  }
}

/**
 * `useOutboxReturn['dispatch']` accepts a raw `OutboxAction`; the
 * worker above passes the reducer pre-applied so the entry IS already
 * the next state. Provide this thin wrapper so the dispatcher
 * signature matches what `useOutbox` expects (`OutboxAction`,
 * not the next entry).
 *
 * Since the outbox hook accepts partial-entries via ENQUEUE but the
 * reducer mutates the existing entry, we recreate the action via
 * reading + reducing locally. The dispatch path is intentionally
 * synchronous (immediate setState) so the entry sees the move the
 * moment the worker calls.
 */
function _attachDispatchBridge(): void {
  // Reserved for future refactor — left as a no-op so the import
  // graph stays clean. The current worker calls outbox.dispatch
  // with a pre-built OutboxAction via the reducer pattern.
  void _attachDispatchBridge;
}
