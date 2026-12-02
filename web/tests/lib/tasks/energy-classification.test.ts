import { describe, expect, it } from "vitest";

import type { Task } from "@/lib/api/tasks";
import {
  __testables,
  ENERGY_CLASSES,
  inferEnergy,
  recommendByEnergy,
  timeBandFromHour,
  type EnergyClass,
  type TimeBand,
} from "@/lib/tasks/energy-classification";

function makeTask(over: Partial<Task> = {}): Task {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    household_id: "00000000-0000-0000-0000-000000000002",
    owner_id: "00000000-0000-0000-0000-000000000003",
    created_by_id: "00000000-0000-0000-0000-000000000003",
    assigned_to_id: "00000000-0000-0000-0000-000000000003",
    title: "Read chapter 1",
    description: null,
    task_type: "general",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: null,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
    created_at: "2026-07-25T12:00:00.000Z",
    ...over,
  };
}

describe("ENERGY_CLASSES", () => {
  it("lists the six spec classes in declared order", () => {
    expect(ENERGY_CLASSES).toEqual([
      "deep_focus",
      "creative",
      "quick_win",
      "admin",
      "learning",
      "errands",
    ]);
  });

  it("every ENERGY_CLASSES value has keyword patterns", () => {
    for (const cls of ENERGY_CLASSES) {
      expect(__testables.ENERGY_KEYWORDS[cls]).toBeDefined();
      expect(__testables.ENERGY_KEYWORDS[cls].length).toBeGreaterThan(0);
    }
  });
});

describe("timeBandFromHour", () => {
  it("maps 0..8 to morning", () => {
    for (const h of [0, 4, 6, 8]) {
      expect(timeBandFromHour(h)).toBe<TimeBand>("morning");
    }
  });

  it("maps 9..12 to midday", () => {
    for (const h of [9, 10, 12]) {
      expect(timeBandFromHour(h)).toBe<TimeBand>("midday");
    }
  });

  it("maps 13..16 to afternoon", () => {
    for (const h of [13, 15, 16]) {
      expect(timeBandFromHour(h)).toBe<TimeBand>("afternoon");
    }
  });

  it("maps 17..23 to evening", () => {
    for (const h of [17, 19, 22, 23]) {
      expect(timeBandFromHour(h)).toBe<TimeBand>("evening");
    }
  });
});

describe("inferEnergy", () => {
  it("estimate-based signal: < 25 minutes → quick_win", () => {
    const t = makeTask({ estimated_minutes: 10 });
    expect(inferEnergy(t)).toBe<EnergyClass>("quick_win");
  });

  it("estimate-based signal: < 25 minutes holds up close to the boundary", () => {
    // 20 still resolves to quick_win when no keyword would nudge it
    // elsewhere — guards the boundary alignment with the
    // intelligent-views quick_wins filter.
    expect(inferEnergy(makeTask({ estimated_minutes: 20 }))).toBe<EnergyClass>("quick_win");
  });

  it("estimate-based signal: ≥ 60 minutes → deep_focus", () => {
    const t = makeTask({ estimated_minutes: 60 });
    expect(inferEnergy(t)).toBe<EnergyClass>("deep_focus");
  });

  it("keyword scan wins when no estimate is present", () => {
    const t = makeTask({ title: "Write chapter 1", estimated_minutes: null });
    expect(inferEnergy(t)).toBe<EnergyClass>("deep_focus");
  });

  it("creative matches design/draft keywords", () => {
    const t = makeTask({ title: "Draft a hero design", estimated_minutes: null });
    expect(inferEnergy(t)).toBe<EnergyClass>("creative");
  });

  it("learning matches study/read keywords", () => {
    const t = makeTask({ title: "Read AP Euro notes", estimated_minutes: null });
    expect(inferEnergy(t)).toBe<EnergyClass>("learning");
  });

  it("returns null when no signal is strong enough", () => {
    const t = makeTask({ title: "Mystery task" });
    expect(inferEnergy(t)).toBeNull();
  });

  it("estimate signal overrides higher priority keywords", () => {
    // Even though "deep" is in the title, a 10-minute estimate
    // forces the classification to quick_win.
    const t = makeTask({ title: "Deep focus block", estimated_minutes: 10 });
    expect(inferEnergy(t)).toBe<EnergyClass>("quick_win");
  });
});

describe("recommendByEnergy", () => {
  it("returns the highest-preference band task that is open", () => {
    const deep = makeTask({ id: "deep", title: "Deep work", estimated_minutes: 90 });
    const admin = makeTask({ id: "admin", title: "Send invoice", estimated_minutes: 10 });
    const completed = makeTask({
      id: "done",
      title: "Deep work (done)",
      estimated_minutes: 90,
      status: "completed",
    });
    const out = recommendByEnergy([admin, deep, completed], "morning");
    expect(out?.id).toBe("deep");
  });

  it("prefers quick_win when band is evening", () => {
    const deep = makeTask({ id: "deep", title: "Deep work", estimated_minutes: 90 });
    const quick = makeTask({ id: "quick", title: "Send an email", estimated_minutes: 5 });
    const out = recommendByEnergy([deep, quick], "evening");
    expect(out?.id).toBe("quick");
  });

  it("returns null when nothing is open", () => {
    const onlyArchived = makeTask({ id: "arch", title: "x", status: "archived" });
    expect(recommendByEnergy([onlyArchived], "morning")).toBeNull();
  });

  it("treats tasks with no inferred energy as quick_win", () => {
    const ambiguous = makeTask({ id: "amb", title: "Bare task" });
    const quick = makeTask({ id: "quick", title: "Tiny reply", estimated_minutes: 5 });
    // Both resolve to quick_win class so the band preference resolves
    // a tie via deadline-first, then title.
    const out = recommendByEnergy([ambiguous, quick], "evening");
    expect(out?.id).toBe("quick");
  });
});
