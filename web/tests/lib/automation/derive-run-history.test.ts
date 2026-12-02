import { describe, expect, it } from "vitest";

import {
  deriveRunHistory,
  deriveRunHistoryByAutomation,
} from "@/lib/automation/derive-run-history";

import { AUTOMATION_TEST_FIXTURE_NOW, isoOffset, makeRun } from "./_factories";

const NOW = new Date(AUTOMATION_TEST_FIXTURE_NOW);

describe("deriveRunHistory", () => {
  it("returns zero summary for empty run list", () => {
    const summary = deriveRunHistory([], NOW);
    expect(summary.total_runs).toBe(0);
    expect(summary.success_rate_pct).toBe(0);
    expect(summary.last_fired_at).toBeNull();
    expect(summary.pending_undos).toBe(0);
  });

  it("counts succeeded + pending_undos when rollback_token is in the future", () => {
    const runs = [
      // 7 days ago fired, undo still available 20h from now.
      makeRun({
        fired_at: isoOffset(-24 * 7),
        undo_expires_at: isoOffset(20),
        rollback_token: "undo-test-1",
      }),
      // 14 days ago fired, no undo at all.
      makeRun({
        fired_at: isoOffset(-24 * 14),
        undo_expires_at: null,
        rollback_token: null,
        action_receipts: [
          { kind: "send_reminder", status: "ok", message: null, rollback_token: null },
        ],
      }),
      // Yesterday fired, partial result.
      makeRun({ fired_at: isoOffset(-24 * 1), status: "partial", rollback_token: null }),
    ];
    const summary = deriveRunHistory(runs, NOW);
    expect(summary.total_runs).toBe(3);
    expect(summary.succeeded_runs).toBe(2);
    expect(summary.partial_runs).toBe(1);
    expect(summary.last_fired_at).not.toBeNull();
    // Pending undos: only the 1 with rollback_token AND future undo_expires_at.
    expect(summary.pending_undos).toBe(1);
  });

  it("computes success_rate_pct ignoring skipped runs", () => {
    const partial = makeRun({ status: "partial" });
    const skipped = makeRun({ status: "skipped" });
    const summary = deriveRunHistory([partial, skipped], NOW);
    // Considered = 1 (partial), succeeded = 0 → 0%
    expect(summary.success_rate_pct).toBe(0);
  });

  it("deriveRunHistoryByAutomation groups correctly", () => {
    const a = makeRun({ automation_id: "a-1" });
    const b = makeRun({ automation_id: "a-2", status: "failed" });
    const grouped = deriveRunHistoryByAutomation([a, b], NOW);
    expect(grouped["a-1"]!.total_runs).toBe(1);
    expect(grouped["a-1"]!.succeeded_runs).toBe(1);
    expect(grouped["a-2"]!.total_runs).toBe(1);
    expect(grouped["a-2"]!.failed_runs).toBe(1);
  });
});
