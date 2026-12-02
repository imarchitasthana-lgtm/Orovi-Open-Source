import { describe, expect, it } from "vitest";

import {
  EMPTY_INBOX_COUNTS,
  __testables,
  deriveInboxEmptyState,
  deriveNotificationEmptyState,
} from "@/lib/notifications/derive-empty-state";

import { makePrefs } from "./_factories";

describe("derive-empty-state", () => {
  it("exposes all 5 inbox empty variants with required shape", () => {
    const variants = ["fresh_inbox", "all_caught_up", "ai_silent", "no_briefing", "quiet_mode"] as const;
    for (const variant of variants) {
      const state = deriveNotificationEmptyState(variant);
      expect(state.variant).toBe(variant);
      expect(state.headline.length).toBeGreaterThan(0);
      expect(state.body.length).toBeGreaterThan(0);
      expect(state.forward_action.label.length).toBeGreaterThan(0);
      expect(state.forward_action.href.length).toBeGreaterThan(0);
    }
  });

  it("returns null when totalCount > 0 — the caller renders the trays instead", () => {
    const out = deriveInboxEmptyState(
      { ...EMPTY_INBOX_COUNTS, important: 1 },
      makePrefs(),
    );
    expect(out).toBeNull();
  });

  it("returns ai_silent when prefs.ai_permission is off and inbox is empty", () => {
    const out = deriveInboxEmptyState(
      EMPTY_INBOX_COUNTS,
      makePrefs({ ai_permission: "off" }),
    );
    expect(out?.variant).toBe("ai_silent");
    expect(out?.forward_action.href).toContain("/settings/ai");
  });

  it("returns all_caught_up by default when inbox is empty", () => {
    const out = deriveInboxEmptyState(EMPTY_INBOX_COUNTS, makePrefs());
    expect(out?.variant).toBe("all_caught_up");
  });

  it("returns quiet_mode when in_quiet_hours is true", () => {
    const out = deriveInboxEmptyState(
      EMPTY_INBOX_COUNTS,
      makePrefs(),
      { in_quiet_hours: true },
    );
    expect(out?.variant).toBe("quiet_mode");
    expect(out?.forward_action.href).toContain("/inbox/settings");
  });

  it("EMPTY_INBOX_COUNTS sums to zero", () => {
    const { totalCount } = __testables;
    expect(totalCount(EMPTY_INBOX_COUNTS)).toBe(0);
    expect(
      totalCount({
        important: 1,
        recommended: 2,
        insights: 3,
        reminders: 4,
        achievements: 1,
        updates: 2,
      }),
    ).toBe(13);
  });
});
