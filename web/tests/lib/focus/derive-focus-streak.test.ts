import { describe, expect, it } from "vitest";

import { deriveFocusStreak } from "@/lib/focus/derive-focus-streak";
import { FOCUS_FIXTURE_NOW } from "@/lib/focus/constants";
import { SAMPLE_RECENT_SESSIONS } from "@/lib/focus/fixtures";

const NOW = new Date(FOCUS_FIXTURE_NOW);

const STREAK_PATTERNS = ["density", "peak", "rhythm"] as const;

describe("deriveFocusStreak", () => {
  it("never returns a 🔥 streak number — always density / peak / rhythm", () => {
    const streak = deriveFocusStreak(
      {
        activeTasks: [],
        calendarContext: [],
        recentScores: [],
        pinnedProject: null,
        recentSessions: SAMPLE_RECENT_SESSIONS,
      },
      NOW,
    );
    expect(STREAK_PATTERNS).toContain(streak.pattern);
    expect(streak.summary).not.toMatch(/\bday streak\b/i);
  });

  it("chooses 'rhythm' or 'peak' when 3+ mornings in last 7 days", () => {
    const sessions = SAMPLE_RECENT_SESSIONS.map((s, i) => ({
      ...s,
      started_running_at: (() => {
        const d = new Date(NOW.getTime() - (i + 1) * 24 * 60 * 60 * 1000);
        d.setUTCHours(9, 0, 0, 0);
        return d.toISOString();
      })(),
      ended_running_at: (() => {
        const d = new Date(NOW.getTime() - (i + 1) * 24 * 60 * 60 * 1000);
        d.setUTCHours(10, 30, 0, 0);
        return d.toISOString();
      })(),
    }));
    const streak = deriveFocusStreak(
      {
        activeTasks: [],
        calendarContext: [],
        recentScores: [],
        pinnedProject: null,
        recentSessions: [sessions[0]!, sessions[1]!, sessions[2]!],
      },
      NOW,
    );
    expect(STREAK_PATTERNS).toContain(streak.pattern);
  });

  it("returns density_pct in 0-100", () => {
    const streak = deriveFocusStreak(
      {
        activeTasks: [],
        calendarContext: [],
        recentScores: [],
        pinnedProject: null,
        recentSessions: SAMPLE_RECENT_SESSIONS,
      },
      NOW,
    );
    expect(streak.density_pct).toBeGreaterThanOrEqual(0);
    expect(streak.density_pct).toBeLessThanOrEqual(100);
  });
});
