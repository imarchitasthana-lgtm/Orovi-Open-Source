import { describe, expect, it } from "vitest";

import { deriveAiHome } from "@/lib/ai/home-suggestions";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";

const NOW = new Date("2026-07-28T12:00:00Z");

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    owner_id: "550e8400-e29b-41d4-a716-446655440002",
    created_by_id: "550e8400-e29b-41d4-a716-446655440002",
    assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "T",
    description: null,
    task_type: "personal",
    priority: "medium",
    status: "pending",
    deadline: null,
    estimated_minutes: 30,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
    ...overrides,
  };
}

function journal(overrides: Partial<JournalEntry> = {}): JournalEntry {
  return {
    id: "550e8400-e29b-41d4-a716-446655440099",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-28",
    content: "Today's reflection.",
    content_format: "markdown",
    revision_id: 1,
    tags: null,
    entry_metadata: null,
    extraction_status: "completed",
    extraction_run_at: null,
    created_at: "2026-07-28T08:00:00Z",
    updated_at: "2026-07-28T08:00:00Z",
    ...overrides,
  };
}

function book(overrides: Partial<Book> = {}): Book {
  return {
    id: "550e8400-e29b-41d4-a716-446655440099",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    profile_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "Atomic Habits",
    author: "James Clear",
    description: null,
    cover_url: null,
    status: "currently_reading",
    format: "paperback",
    total_pages: 320,
    current_page: 145,
    started_at: "2026-07-01T10:00:00Z",
    finished_at: null,
    last_opened_at: "2026-07-27T08:30:00Z",
    estimated_time_remaining_minutes: 180,
    tags: ["productivity"],
    metadata: null,
    created_at: "2026-07-27T08:30:00Z",
    updated_at: "2026-07-27T08:30:00Z",
    ...overrides,
  };
}

describe("deriveAiHome", () => {
  it("returns a centered insight and a salutation for empty input", () => {
    const home = deriveAiHome({ tasks: [], journalToday: undefined, journalRecent: [], books: [], today: NOW });
    expect(home.greeting.salutation).toMatch(/morning|afternoon|evening|Late evening/);
    expect(home.greeting.timeOfDay).toMatch(/morning|afternoon|evening|late/);
    expect(home.priorities).toEqual([]);
    expect(home.upcomingDeadlines).toEqual([]);
    expect(home.accomplishments).toEqual([]);
    expect(home.opportunities.length).toBeGreaterThan(0);
  });

  it("surfaces the overdue-rule insight when a task is past its deadline", () => {
    const home = deriveAiHome({
      tasks: [
        task({
          id: "1",
          title: "Old priority",
          status: "pending",
          deadline: "2020-01-01T00:00:00Z",
        }),
      ],
      journalToday: journal(),
      journalRecent: [],
      books: [],
      today: NOW,
    });
    expect(home.insight.id).toBe("insight.overdue");
    expect(home.insight.tone).toBe("warning");
  });

  it("extracts the top 3 priorities (high first, then deadline asc)", () => {
    const home = deriveAiHome({
      tasks: [
        task({ id: "1", priority: "low", deadline: "2030-01-01T00:00:00Z" }),
        task({ id: "2", priority: "high", deadline: "2099-01-01T00:00:00Z" }),
        task({ id: "3", priority: "high", deadline: "2026-12-01T00:00:00Z" }),
        task({ id: "4", priority: "medium", deadline: null }),
        task({ id: "5", priority: "high", deadline: "2027-01-01T00:00:00Z", status: "completed" }),
      ],
      journalToday: undefined,
      journalRecent: [],
      books: [],
      today: NOW,
    });
    expect(home.priorities.map((p) => p.id)).toEqual(["3", "2", "4"]);
    // Completed tasks are dropped even if "high".
    expect(home.priorities.find((p) => p.id === "5")).toBeUndefined();
  });

  it("upcoming deadlines contains only future or near-future tasks", () => {
    const home = deriveAiHome({
      tasks: [
        task({ id: "1", deadline: "2030-12-31T00:00:00Z", status: "pending" }),
        task({ id: "2", deadline: "2026-07-29T00:00:00Z", status: "pending" }),
        task({ id: "3", deadline: null, status: "pending" }),
      ],
      journalToday: undefined,
      journalRecent: [],
      books: [],
      today: NOW,
    });
    expect(home.upcomingDeadlines.length).toBeGreaterThan(0);
    expect(home.upcomingDeadlines.length).toBeLessThanOrEqual(5);
    // Task without a deadline is filtered out.
    expect(home.upcomingDeadlines.find((d) => d.id === "3")).toBeUndefined();
  });

  it("recent accomplishments are limited to tasks completed in last 7 days", () => {
    const home = deriveAiHome({
      tasks: [
        task({ id: "1", status: "completed", completed_at: "2026-07-27T10:00:00Z" }),
        task({ id: "2", status: "completed", completed_at: "2026-06-01T10:00:00Z" }),
        task({ id: "3", status: "completed", completed_at: "2026-07-25T10:00:00Z" }),
      ],
      journalToday: undefined,
      journalRecent: [],
      books: [],
      today: NOW,
    });
    expect(home.accomplishments.map((a) => a.id)).toEqual(["1", "3"]);
  });

  it("opportunities collapses to plan-my-week when data exists", () => {
    const home = deriveAiHome({
      tasks: [task({ id: "1" })],
      journalToday: journal(),
      journalRecent: [journal({ id: "j" })],
      books: [book()],
      today: NOW,
    });
    expect(home.opportunities).toHaveLength(1);
    expect(home.opportunities[0]?.kind).toBe("plan-week");
  });

  it("memory line maps to tasks when weekly completions are high enough", () => {
    const home = deriveAiHome({
      tasks: [
        task({ id: "a", status: "completed", completed_at: "2026-07-27T10:00:00Z" }),
        task({ id: "b", status: "completed", completed_at: "2026-07-26T10:00:00Z" }),
        task({ id: "c", status: "completed", completed_at: "2026-07-25T10:00:00Z" }),
      ],
      journalToday: undefined,
      journalRecent: [],
      books: [],
      today: NOW,
    });
    expect(home.memory?.source).toBe("tasks");
    expect(home.memory?.text).toMatch(/completed\b.*priorities/i);
  });

  it("memory line surfaces a weekly journal pattern when ≥3 of last 4 Sundays have entries", () => {
    // NOW is 2026-07-28 (Tuesday). The last 4 Sundays within 28 days are
    // 2026-07-26, 2026-07-19, 2026-07-12, 2026-07-05. Four entries that
    // hit all four of those dates should promote the pattern line ahead
    // of any single-data-point rule.
    const sundayEntries: JournalEntry[] = [
      journal({ id: "sun-1", entry_date: "2026-07-26", content: "Sunday reflection." }),
      journal({ id: "sun-2", entry_date: "2026-07-19", content: "Sunday reflection." }),
      journal({ id: "sun-3", entry_date: "2026-07-12", content: "Sunday reflection." }),
      journal({ id: "sun-4", entry_date: "2026-07-05", content: "Sunday reflection." }),
    ];
    const home = deriveAiHome({
      tasks: [],
      journalToday: undefined,
      journalRecent: sundayEntries,
      books: [],
      today: NOW,
    });
    expect(home.memory?.source).toBe("journal");
    expect(home.memory?.text).toBe("You usually journal on Sundays.");
  });

  it("memory line does not surface a weekly pattern with only 2 of last 4 Sundays", () => {
    // Only 2 Sundays filled. The pattern rule should fall through so a
    // softer single-data-point line can surface instead.
    const sundayEntries: JournalEntry[] = [
      journal({ id: "sun-1", entry_date: "2026-07-26", content: "Sunday reflection." }),
      journal({ id: "sun-3", entry_date: "2026-07-12", content: "Sunday reflection." }),
    ];
    const home = deriveAiHome({
      tasks: [],
      journalToday: undefined,
      journalRecent: sundayEntries,
      books: [],
      today: NOW,
    });
    // The pattern rule returned null; the cascade reaches the
    // journal rhythm fallback ("You've written N reflections…").
    expect(home.memory?.text).not.toMatch(/You usually journal on/);
  });

  it("memory line does not count updates as writes (uses entry_date over updated_at)", () => {
    // entry_date says all four Sundays had real reflection writes; the
    // pattern rule should pick them up. updated_at is set to midweek to
    // simulate people editing on Wednesday — that must not be allowed to
    // register as a Wednesday habit.
    const sundayEntries: JournalEntry[] = [
      journal({
        id: "sun-1",
        entry_date: "2026-07-26",
        updated_at: "2026-07-29T21:00:00Z", // edited Wednesday
        content: "refined Sunday write",
      }),
      journal({ id: "sun-2", entry_date: "2026-07-19", content: "Sunday reflection." }),
      journal({ id: "sun-3", entry_date: "2026-07-12", content: "Sunday reflection." }),
      journal({ id: "sun-4", entry_date: "2026-07-05", content: "Sunday reflection." }),
    ];
    const home = deriveAiHome({
      tasks: [],
      journalToday: undefined,
      journalRecent: sundayEntries,
      books: [],
      today: NOW,
    });
    expect(home.memory?.text).toBe("You usually journal on Sundays.");
  });

  it("questions returns at least 4 chips, capped at 6", () => {
    const home = deriveAiHome({
      tasks: [task({ id: "1" })],
      journalToday: journal({ content: "" }),
      journalRecent: [
        journal({
          id: "old",
          created_at: "2026-07-20T08:00:00Z",
          updated_at: "2026-07-20T08:00:00Z",
          content: "old reflection",
        }),
      ],
      books: [book()],
      today: NOW,
    });
    expect(home.questions.length).toBeGreaterThanOrEqual(4);
    expect(home.questions.length).toBeLessThanOrEqual(6);
  });
});
