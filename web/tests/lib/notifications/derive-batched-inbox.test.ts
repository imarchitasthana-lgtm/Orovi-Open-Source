import { describe, expect, it } from "vitest";

import {
  __testables,
  assignBucket,
  deriveBatchedInbox,
} from "@/lib/notifications/derive-batched-inbox";

import { makeNotification, makePrefs } from "./_factories";

describe("deriveBatchedInbox", () => {
  it("returns empty buckets when no notifications are passed", () => {
    const batches = deriveBatchedInbox({
      notifications: [],
      prefs: makePrefs(),
    });
    expect(batches.important.notifications).toHaveLength(0);
    expect(batches.recommended.notifications).toHaveLength(0);
    expect(batches.insights.notifications).toHaveLength(0);
    expect(batches.reminders.notifications).toHaveLength(0);
    expect(batches.achievements.notifications).toHaveLength(0);
    expect(batches.updates.notifications).toHaveLength(0);
  });

  it("filters out notification kinds absent from prefs.enabled_kinds", () => {
    const notification = makeNotification({
      id: "n-system",
      kind: "system",
      priority_score: 0.8,
      urgency: 0.8,
      importance: 0.8,
      confidence: 0.8,
      tier: "high",
    });
    const prefs = makePrefs({ enabled_kinds: ["deadline", "schedule"] });
    const batches = deriveBatchedInbox({ notifications: [notification], prefs });
    const total =
      batches.important.notifications.length +
      batches.updates.notifications.length +
      batches.recommended.notifications.length;
    expect(total).toBe(0);
  });

  it("places critical deadline notifications in the important tray", () => {
    const n = makeNotification({
      id: "n-deadline",
      kind: "deadline",
      priority_score: 0.92,
      urgency: 0.95,
      importance: 0.85,
      confidence: 0.92,
      tier: "critical",
    });
    const batches = deriveBatchedInbox({ notifications: [n], prefs: makePrefs() });
    expect(batches.important.notifications).toContainEqual(n);
    expect(batches.reminders.notifications).toHaveLength(0);
  });

  it("places default-tier reminders in the reminders tray", () => {
    const n = makeNotification({
      id: "n-habit",
      kind: "habit",
      priority_score: 0.32,
      urgency: 0.4,
      importance: 0.3,
      confidence: 0.45,
      tier: "default",
    });
    const batches = deriveBatchedInbox({ notifications: [n], prefs: makePrefs() });
    expect(batches.reminders.notifications).toContainEqual(n);
  });

  it("places high-confidence ai_insight in insights tray", () => {
    const n = makeNotification({
      id: "n-insight",
      kind: "ai_insight",
      priority_score: 0.6,
      urgency: 0.4,
      importance: 0.7,
      confidence: 0.85,
      tier: "high",
    });
    const batches = deriveBatchedInbox({ notifications: [n], prefs: makePrefs() });
    expect(batches.insights.notifications).toContainEqual(n);
  });

  it("low-confidence insights split to updates when hide_low_confidence_insights", () => {
    const n = makeNotification({
      id: "n-low-insight",
      kind: "ai_insight",
      priority_score: 0.4,
      urgency: 0.2,
      importance: 0.4,
      confidence: 0.5,
      tier: "default",
    });
    const split = deriveBatchedInbox({
      notifications: [n],
      prefs: makePrefs(),
      hide_low_confidence_insights: true,
    });
    expect(split.insights.notifications).toHaveLength(0);
    expect(split.updates.notifications).toContainEqual(n);
  });

  it("places achievements in achievements tray regardless of score", () => {
    const n = makeNotification({
      id: "n-win",
      kind: "achievement",
      priority_score: 0.5,
      tier: "default",
    });
    const batches = deriveBatchedInbox({ notifications: [n], prefs: makePrefs() });
    expect(batches.achievements.notifications).toContainEqual(n);
  });

  it("quiet notifications are filtered out from the inbox entirely", () => {
    const quiet = makeNotification({ id: "n-quiet", kind: "quiet", priority_score: 0.04, tier: "silent" });
    const batches = deriveBatchedInbox({ notifications: [quiet], prefs: makePrefs() });
    const total =
      batches.important.notifications.length +
      batches.recommended.notifications.length +
      batches.insights.notifications.length +
      batches.reminders.notifications.length +
      batches.achievements.notifications.length +
      batches.updates.notifications.length;
    expect(total).toBe(0);
  });

  it("sorts trays by priority_score desc, then recency desc", () => {
    const older = makeNotification({
      id: "old",
      kind: "deadline",
      priority_score: 0.6,
      created_at: new Date("2026-08-01T08:00:00Z"),
    });
    const newer = makeNotification({
      id: "new",
      kind: "deadline",
      priority_score: 0.6,
      created_at: new Date("2026-08-06T08:00:00Z"),
    });
    const higher = makeNotification({
      id: "high",
      kind: "deadline",
      priority_score: 0.9,
      urgency: 0.95,
      importance: 0.9,
      confidence: 0.9,
      tier: "critical",
      created_at: new Date("2026-08-04T08:00:00Z"),
    });
    const batches = deriveBatchedInbox({
      notifications: [older, newer, higher],
      prefs: makePrefs(),
    });
    expect(batches.important.notifications.map((n) => n.id)).toEqual(["high"]);
    expect(batches.reminders.notifications.map((n) => n.id)).toEqual(["new", "old"]);
  });

  it("assignBucket exposes a single-notification helper", () => {
    const { assignBucket: assign } = __testables;
    const n = makeNotification({
      id: "x",
      kind: "ai_insight",
      tier: "high",
      confidence: 0.85,
    });
    expect(assign(n, makePrefs())).toBe("insights");
  });
});
