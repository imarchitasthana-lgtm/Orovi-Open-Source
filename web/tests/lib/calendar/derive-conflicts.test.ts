import { describe, expect, it } from "vitest";

import {
  findConflicts,
  suggestReschedule,
} from "@/lib/calendar";
import {
  __testables as internals,
} from "@/lib/calendar/derive-conflicts";

import { makeEvent } from "./_factories";

describe("findConflicts", () => {
  it("returns no conflicts when input is empty", () => {
    expect(findConflicts([])).toEqual([]);
  });

  it("returns no conflicts when events do not overlap", () => {
    const events = [
      makeEvent("a", "meeting", 9 * 60, 10 * 60),
      makeEvent("b", "meeting", 11 * 60, 12 * 60),
    ];
    expect(findConflicts(events)).toEqual([]);
  });

  it("returns a single conflict when two events overlap", () => {
    const events = [
      makeEvent("meeting", "meeting", 14 * 60, 15 * 60),
      makeEvent("personal", "personal", 14 * 60, 16 * 60),
    ];
    const [conflict] = findConflicts(events);
    expect(conflict).toBeDefined();
    expect(conflict?.overlap_minutes).toBe(60);
  });

  it("recommends moving the lower-priority event (meeting wins over personal)", () => {
    const events = [
      makeEvent("meeting", "meeting", 14 * 60, 15 * 60),
      makeEvent("personal", "personal", 14 * 60, 16 * 60),
    ];
    const [conflict] = findConflicts(events);
    expect(conflict?.recommended_to_move).toBe("overlap");
    expect(conflict?.overlap.title).toBe("personal");
  });

  it("recommends moving the lower-priority event (meeting wins over school_work)", () => {
    // meeting (priority 7) + school_work (priority 6). Meeting is
    // higher priority, so it's the primary; school_work is overlap
    // and was nominated to move.
    const events = [
      makeEvent("m1", "meeting", 14 * 60, 15 * 60),
      makeEvent("sw", "school_work", 14 * 60, 16 * 60),
    ];
    const [conflict] = findConflicts(events);
    expect(conflict?.recommended_to_move).toBe("overlap");
    expect(conflict?.overlap.title).toBe("sw");
    expect(conflict?.primary.kind).toBe("meeting");
  });

  it("pair id is deterministic across input order", () => {
    const a = makeEvent("a", "meeting", 14 * 60, 15 * 60);
    const b = makeEvent("b", "personal", 14 * 60, 16 * 60);
    const listA = findConflicts([a, b]);
    const listB = findConflicts([b, a]);
    expect(listA[0]?.id).toBe(listB[0]?.id);
  });

  it("suggestReschedule returns the nominated event", () => {
    const events = [
      makeEvent("meeting", "meeting", 14 * 60, 15 * 60),
      makeEvent("personal", "personal", 14 * 60, 16 * 60),
    ];
    const [conflict] = findConflicts(events);
    const nominated = suggestReschedule(events, conflict!.id);
    expect(nominated?.title).toBe("personal");
  });
});

internals;
