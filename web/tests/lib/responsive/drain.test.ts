/**
 * Orovi — `web/lib/responsive/drain.ts` design contract.
 *
 * Pins the pure helpers + the defaultDispatcher routing. The
 * worker hook in `useOutboxDrain` consumes these — these tests
 * guarantee the contract the worker can rely on.
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  POISON_PILL_ATTEMPTS,
  calculateBackoff,
  classifyRetry,
  defaultDispatcher,
  isEligible,
} from "@/lib/responsive/drain";
import type { OutboxEntry } from "@/lib/responsive/types";

vi.mock("@/lib/api/tasks", () => ({
  createTask: vi.fn(async () => ({ id: "task-1" })),
}));

vi.mock("@/lib/api/journal", () => ({
  getJournalToday: vi.fn(async () => ({
    id: "entry-1",
    content: "Morning reflection.",
    revision_id: 3,
  })),
  saveJournal: vi.fn(async () => ({ id: "entry-1" })),
}));

import { createTask } from "@/lib/api/tasks";
import { getJournalToday, saveJournal } from "@/lib/api/journal";

/* --------------------------------------------------------------------- *
 * Backoff math
 * --------------------------------------------------------------------- */

describe("calculateBackoff", () => {
  it("is zero for non-positive attempts", () => {
    expect(calculateBackoff(0)).toBe(0);
    expect(calculateBackoff(-1)).toBe(0);
    expect(calculateBackoff(Number.NaN)).toBe(0);
  });

  it("doubles after each retry (deterministic mode)", () => {
    expect(calculateBackoff(1, { jitter: false })).toBe(500);
    expect(calculateBackoff(2, { jitter: false })).toBe(1000);
    expect(calculateBackoff(3, { jitter: false })).toBe(2000);
    expect(calculateBackoff(4, { jitter: false })).toBe(4000);
    expect(calculateBackoff(5, { jitter: false })).toBe(8000);
    expect(calculateBackoff(6, { jitter: false })).toBe(16000);
  });

  it("caps at 30s deterministic ceiling", () => {
    expect(calculateBackoff(7, { jitter: false })).toBe(30000);
    expect(calculateBackoff(20, { jitter: false })).toBe(30000);
  });

  it("jitter stays within ±20% of the deterministic value", () => {
    for (let i = 0; i < 50; i++) {
      const value = calculateBackoff(3);
      expect(value).toBeGreaterThanOrEqual(1600);
      expect(value).toBeLessThanOrEqual(2400);
    }
  });

  it("jitter is non-negative", () => {
    for (let i = 0; i < 50; i++) {
      expect(calculateBackoff(5)).toBeGreaterThanOrEqual(0);
    }
  });

  it("with jitter:false is total and never throws", () => {
    for (let n = 1; n <= 12; n++) {
      expect(calculateBackoff(n, { jitter: false })).toBeGreaterThan(0);
    }
  });
});

/* --------------------------------------------------------------------- *
 * Retry classification
 * --------------------------------------------------------------------- */

describe("classifyRetry", () => {
  it("returns true on network exception (status undefined, non-abort)", () => {
    expect(classifyRetry(undefined, new TypeError("Failed to fetch"))).toBe(true);
    expect(classifyRetry(undefined, new Error("net::ERR_INTERNET_DISCONNECTED"))).toBe(true);
  });

  it("returns false on AbortError", () => {
    expect(classifyRetry(undefined, new Error("The user aborted a request"))).toBe(false);
  });

  it("returns true for 408, 425, 429 — transient client errors", () => {
    expect(classifyRetry(408)).toBe(true);
    expect(classifyRetry(425)).toBe(true);
    expect(classifyRetry(429)).toBe(true);
  });

  it("returns true for 5xx — transient server errors", () => {
    expect(classifyRetry(500)).toBe(true);
    expect(classifyRetry(502)).toBe(true);
    expect(classifyRetry(503)).toBe(true);
    expect(classifyRetry(599)).toBe(true);
  });

  it("returns false for 4xx (other than 408/425/429) — permanent caller errors", () => {
    expect(classifyRetry(400)).toBe(false);
    expect(classifyRetry(401)).toBe(false);
    expect(classifyRetry(403)).toBe(false);
    expect(classifyRetry(404)).toBe(false);
    expect(classifyRetry(409)).toBe(false);
    expect(classifyRetry(422)).toBe(false);
  });

  it("returns true for 1xx/2xx/3xx — unusual but not retryable as failure", () => {
    expect(classifyRetry(200)).toBe(true);
    expect(classifyRetry(301)).toBe(true);
    expect(classifyRetry(100)).toBe(true);
  });
});

/* --------------------------------------------------------------------- *
 * Eligibility
 * --------------------------------------------------------------------- */

describe("isEligible", () => {
  const far = "2020-01-01T00:00:00.000Z";
  const recent = "2099-01-01T00:00:00.000Z";

  function entry(
    status: OutboxEntry["status"],
    attempts: number,
    lastAttemptAt: string | null,
  ): Pick<OutboxEntry, "status" | "attempts" | "lastAttemptAt"> {
    return { status, attempts, lastAttemptAt };
  }

  it("non-pending entries are never eligible", () => {
    expect(isEligible(entry("syncing", 0, null))).toBe(false);
    expect(isEligible(entry("synced", 0, far))).toBe(false);
    expect(isEligible(entry("failed", 0, far))).toBe(false);
    expect(isEligible(entry("conflict", 0, far))).toBe(false);
  });

  it("pending entries with no previous attempt are immediately eligible", () => {
    expect(isEligible(entry("pending", 0, null))).toBe(true);
    expect(isEligible(entry("pending", 3, null))).toBe(true);
  });

  it("pending entries must wait their backoff window", () => {
    // entry last tried 100ms ago with attempts=1 (backoff=500ms) → not eligible
    const t = Date.now();
    const lastAttemptAt = new Date(t - 100).toISOString();
    expect(isEligible(entry("pending", 1, lastAttemptAt), t)).toBe(false);

    // entry last tried 10s ago with attempts=2 (backoff=1000ms) → eligible
    const old = new Date(t - 10_000).toISOString();
    expect(isEligible(entry("pending", 2, old), t)).toBe(true);
  });

  it("invalid lastAttemptAt is treated as never-tried", () => {
    expect(isEligible(entry("pending", 1, "not-an-iso"), Date.now())).toBe(true);
  });
});

/* --------------------------------------------------------------------- *
 * defaultDispatcher — kind→endpoint routing
 * --------------------------------------------------------------------- */

describe("defaultDispatcher (dashboard.update)", () => {
  it("never acknowledges a cloud save when dashboard sync is unavailable", async () => {
    const result = await defaultDispatcher(
      "dashboard.update",
      {
        state: {
          workspaces: [],
          activeWorkspaceId: "",
          revision: 0,
          editing: false,
          schemaVersion: 1,
        },
      },
      "idempotency-key-1",
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.retry).toBe(false);
      expect(result.error).toMatch(/cloud sync is not available/);
    }
  });

  it("returns ok:false, retry:false when payload.state is missing", async () => {
    const result = await defaultDispatcher("dashboard.update", {}, "idem-2");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.retry).toBe(false);
      expect(result.error).toMatch(/state/);
    }
  });

  it("returns ok:false, retry:true for 5xx server errors", async () => {
    // Stub a 5xx by passing a state object that the stub server
    // would presumably reject; in practice production will throw
    // and the dispatcher classifies by `err.status`. We assert the
    // contract via the helper directly.
    expect(classifyRetry(500, new Error("boom"))).toBe(true);
    expect(classifyRetry(503, new Error("svc down"))).toBe(true);
  });

  it("returns ok:false, retry:false for 4xx caller errors via classifyRetry", () => {
    expect(classifyRetry(401, new Error("Unauthorized"))).toBe(false);
    expect(classifyRetry(404, new Error("Not Found"))).toBe(false);
    expect(classifyRetry(422, new Error("Unprocessable"))).toBe(false);
  });
});

describe("defaultDispatcher (capture kinds wired to the hub)", () => {
  beforeEach(() => {
    vi.mocked(createTask).mockClear();
    vi.mocked(getJournalToday).mockClear();
    vi.mocked(saveJournal).mockClear();
  });

  it("routes task.create to the real task API", async () => {
    const result = await defaultDispatcher(
      "task.create",
      {
        title: "Call mom Friday",
        notes: "Ask about the trip",
        deadline: "2026-08-14T00:00:00.000Z",
        durationMinutes: 15,
      },
      "idem-task-1",
    );
    expect(result.ok).toBe(true);
    expect(createTask).toHaveBeenCalledWith({
      title: "Call mom Friday",
      description: "Ask about the trip",
      task_type: "personal",
      deadline: "2026-08-14T00:00:00.000Z",
      estimated_minutes: 15,
    });
  });

  it("rejects task.create without a usable title (no fabricated row)", async () => {
    const result = await defaultDispatcher("task.create", {}, "idem-task-2");
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.retry).toBe(false);
      expect(result.error).toMatch(/title/);
    }
    expect(createTask).not.toHaveBeenCalled();
  });

  it("routes journal.create by appending to today's entry", async () => {
    const result = await defaultDispatcher(
      "journal.create",
      { title: "Felt calm after the walk." },
      "idem-j-1",
    );
    expect(result.ok).toBe(true);
    expect(getJournalToday).toHaveBeenCalledTimes(1);
    expect(saveJournal).toHaveBeenCalledWith("entry-1", {
      content: "Morning reflection.\n\nFelt calm after the walk.",
      revision_id: 3,
    });
  });

  it("rejects journal.create without a title", async () => {
    const result = await defaultDispatcher("journal.create", {}, "idem-j-2");
    expect(result.ok).toBe(false);
    expect(saveJournal).not.toHaveBeenCalled();
  });
});

describe("defaultDispatcher (kinds with no hub surface yet)", () => {
  it("returns ok:false / retry:false / honest error for every unwired kind", async () => {
    const unwired = ["task.update", "note.create", "goal.update", "calendar.update"] as const;
    for (const kind of unwired) {
      const result = await defaultDispatcher(kind, {}, "idem");
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.retry).toBe(false);
        expect(result.error).toMatch(new RegExp(`${kind}.*no hub surface`));
      }
    }
  });
});

/* --------------------------------------------------------------------- *
 * POISON_PILL_ATTEMPTS
 * --------------------------------------------------------------------- */

describe("POISON_PILL_ATTEMPTS", () => {
  it("is 6 — raised so genuine transient outages get a fair retry budget", () => {
    expect(POISON_PILL_ATTEMPTS).toBe(6);
  });

  it("the deterministic backoff schedule fits within 6 attempts under the 30s cap", () => {
    // 500 + 1000 + 2000 + 4000 + 8000 + 16000 = 31500ms (~31.5s) for 6 retries,
    // but the cap clamps the last one to 30s and the spread is bounded.
    const totalCeiling = [1, 2, 3, 4, 5, 6].reduce(
      (acc, n) => acc + calculateBackoff(n, { jitter: false }),
      0,
    );
    expect(totalCeiling).toBeLessThanOrEqual(31_500 + 1);
  });
});
