import { describe, expect, it } from "vitest";

import { deriveInsight } from "@/components/ui/insight-rule";
import type { Book } from "@/lib/api/reading";
import type { JournalEntry } from "@/lib/api/journal";
import type { Task } from "@/lib/api/tasks";

function task(overrides: Partial<Task> = {}): Task {
  return {
    id: "550e8400-e29b-41d4-a716-446655440000",
    household_id: "550e8400-e29b-41d4-a716-446655440001",
    owner_id: "550e8400-e29b-41d4-a716-446655440002",
    created_by_id: "550e8400-e29b-41d4-a716-446655440002",
    assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
    title: "Test task",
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
    id: "550e8400-e29b-41d4-a716-446655440000",
    profile_id: "550e8400-e29b-41d4-a716-446655440001",
    entry_date: "2026-07-28",
    content: "Sample entry.",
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
    id: "550e8400-e29b-41d4-a716-446655440000",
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

describe("deriveInsight", () => {
  it("surfaces overdue priorities first", () => {
    const insight = deriveInsight({
      tasks: [
        task({
          id: "1",
          title: "Old priority",
          deadline: "2020-01-01T00:00:00Z",
        }),
        task({ id: "2", title: "Another", deadline: "2019-01-01T00:00:00Z" }),
      ],
      journalToday: journal(),
      journalRecent: [],
      books: [],
      today: new Date("2026-07-28T12:00:00Z"),
    });
    expect(insight.id).toBe("insight.overdue");
    expect(insight.tone).toBe("warning");
    expect(insight.cta).toEqual({ label: "Triage now", href: "/tasks" });
    expect(insight.headline).toMatch(/priorities? (is|are) past/);
  });

  it("prompts the user to reflect when the journal gap is large", () => {
    const insight = deriveInsight({
      tasks: [task({ deadline: null, status: "in_progress" })],
      journalToday: journal({ content: "" }),
      journalRecent: [
        journal({
          id: "old",
          created_at: "2026-07-20T08:00:00Z",
          updated_at: "2026-07-20T08:00:00Z",
          content: "old",
        }),
      ],
      books: [],
      today: new Date("2026-07-28T12:00:00Z"),
    });
    expect(insight.id).toBe("insight.journal-gap");
    expect(insight.tone).toBe("suggestion");
    expect(insight.cta.href).toBe("/journal");
  });

  it("celebrates weekly velocity when 3+ priorities completed", () => {
    const insight = deriveInsight({
      tasks: [
        task({ id: "a", status: "completed", completed_at: "2026-07-27T08:00:00Z" }),
        task({ id: "b", status: "completed", completed_at: "2026-07-26T08:00:00Z" }),
        task({ id: "c", status: "completed", completed_at: "2026-07-25T08:00:00Z" }),
      ],
      journalToday: journal({ content: "" }),
      journalRecent: [journal({ created_at: "2026-07-28T08:00:00Z", updated_at: "2026-07-28T08:00:00Z", content: "hi" })],
      books: [],
      today: new Date("2026-07-28T12:00:00Z"),
    });
    expect(insight.id).toBe("insight.velocity");
    expect(insight.tone).toBe("praise");
  });

  it("flags a finishing book as a milestone", () => {
    const insight = deriveInsight({
      tasks: [task({ status: "in_progress", deadline: null })],
      journalToday: journal({ content: "today" }),
      journalRecent: [journal({ updated_at: "2026-07-27T08:00:00Z", content: "y" })],
      books: [
        book({
          total_pages: 100,
          current_page: 90,
          last_opened_at: "2026-07-27T10:00:00Z",
        }),
      ],
      today: new Date("2026-07-28T12:00:00Z"),
    });
    expect(insight.id).toBe("insight.reading-milestone");
    expect(insight.tone).toBe("milestone");
  });

  it("falls through to a calm default suggestion on an empty dataset", () => {
    const insight = deriveInsight({
      tasks: [],
      journalToday: undefined,
      journalRecent: [],
      books: [],
      today: new Date("2026-07-28T12:00:00Z"),
    });
    expect(insight.id).toBe("insight.journal-first");
  });
});
