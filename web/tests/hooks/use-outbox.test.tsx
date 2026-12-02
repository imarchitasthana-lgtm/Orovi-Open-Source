import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { useOutbox } from "@/hooks/use-outbox";
import type { OutboxEntry } from "@/lib/responsive/types";

const entry: OutboxEntry = {
  id: "capture-1",
  kind: "task.create",
  payload: { title: "Write once" },
  status: "pending",
  attempts: 0,
  enqueuedAt: "2026-10-01T12:00:00Z",
  lastAttemptAt: null,
  error: null,
};

beforeEach(() => localStorage.removeItem("orovi.outbox.v1"));

describe("offline outbox", () => {
  it("enqueues each capture once, including after another render", async () => {
    const { result, rerender } = renderHook(() => useOutbox());
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    act(() => result.current.enqueue(entry));
    rerender();
    act(() => result.current.enqueue(entry));
    expect(result.current.entries).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem("orovi.outbox.v1")!)).toHaveLength(1);
  });
  it("increments an attempt once per dispatched action", async () => {
    const { result, rerender } = renderHook(() => useOutbox());
    await waitFor(() => expect(result.current.hydrated).toBe(true));
    act(() => result.current.enqueue(entry));
    act(() =>
      result.current.dispatch({ type: "ATTEMPT_START", id: entry.id, ts: "2026-10-01T12:01:00Z" }),
    );
    rerender();
    expect(result.current.entries[0]!.attempts).toBe(1);
  });
});
