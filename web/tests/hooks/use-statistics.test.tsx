import { renderHook, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { listConversations } from "@/lib/api/ai-chat";
import { listJournalRecent } from "@/lib/api/journal";
import { listBooks } from "@/lib/api/reading";
import { listTasks } from "@/lib/api/tasks";
import type { Task } from "@/lib/api/tasks";
import {
  useStatisticsOverview,
  useStatisticsTrends,
  useStatisticsInsights,
  useStatisticsTimeline,
} from "@/hooks/use-statistics";

import { Wrapper } from "../wrapper";

vi.mock("@/lib/api/tasks", () => ({
  listTasks: vi.fn(),
}));

vi.mock("@/lib/api/journal", () => ({
  listJournalRecent: vi.fn(),
}));

vi.mock("@/lib/api/reading", () => ({
  listBooks: vi.fn(),
}));

vi.mock("@/lib/api/ai-chat", () => ({
  listConversations: vi.fn(),
}));

const mockedListTasks = vi.mocked(listTasks);
const mockedListJournalRecent = vi.mocked(listJournalRecent);
const mockedListBooks = vi.mocked(listBooks);
const mockedListConversations = vi.mocked(listConversations);

function createMockTask(status: Task["status"], deadline: string | null = null) {
  return {
    id: "00000000-0000-0000-0000-000000000001",
    household_id: "00000000-0000-0000-0000-000000000002",
    owner_id: "00000000-0000-0000-0000-000000000003",
    created_by_id: "00000000-0000-0000-0000-000000000003",
    assigned_to_id: "00000000-0000-0000-0000-000000000003",
    title: "Mock task",
    description: null,
    task_type: "task",
    priority: "medium" as const,
    status,
    deadline,
    estimated_minutes: null,
    progress_percent: 0,
    recurrence_freq: "none",
    completed_at: null,
    subtasks: [],
  };
}

describe("useStatisticsOverview", () => {
  it("derives statistics from available endpoints", async () => {
    mockedListTasks.mockResolvedValue([
      createMockTask("completed"),
      createMockTask("pending"),
      createMockTask("in_progress"),
    ]);
    mockedListJournalRecent.mockResolvedValue([
      {
        id: "00000000-0000-0000-0000-000000000010",
        profile_id: "00000000-0000-0000-0000-000000000003",
        entry_date: new Date().toISOString().split("T")[0] ?? "",
        content: "Today I wrote twenty words in my journal. ",
        content_format: "markdown",
        revision_id: 1,
        tags: null,
        entry_metadata: null,
        extraction_status: "pending",
        extraction_run_at: null,
        created_at: null,
        updated_at: null,
      },
    ]);
    mockedListBooks.mockResolvedValue([
      {
        id: "00000000-0000-0000-0000-000000000020",
        household_id: "00000000-0000-0000-0000-000000000002",
        profile_id: "00000000-0000-0000-0000-000000000003",
        title: "Finished Book",
        author: "Author",
        description: null,
        cover_url: null,
        status: "finished",
        format: "paperback",
        total_pages: 300,
        current_page: 300,
        started_at: null,
        finished_at: null,
        last_opened_at: null,
        estimated_time_remaining_minutes: null,
        tags: [],
        metadata: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ]);
    mockedListConversations.mockResolvedValue([
      {
        id: "00000000-0000-0000-0000-000000000030",
        profile_id: "00000000-0000-0000-0000-000000000003",
        title: null,
        created_at: null,
        updated_at: null,
      },
    ]);

    const { result } = renderHook(() => useStatisticsOverview("month"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.tasks.total).toBe(3);
    expect(result.current.data?.tasks.completed).toBe(1);
    expect(result.current.data?.tasks.pending).toBe(1);
    expect(result.current.data?.tasks.in_progress).toBe(1);
    expect(result.current.data?.journal.entries_count).toBe(1);
    expect(result.current.data?.journal.total_words).toBe(8);
    expect(result.current.data?.reading.books_finished).toBe(1);
    expect(result.current.data?.ai.total_conversations).toBe(1);
  });

  it("handles empty data gracefully", async () => {
    mockedListTasks.mockResolvedValue([]);
    mockedListJournalRecent.mockResolvedValue([]);
    mockedListBooks.mockResolvedValue([]);
    mockedListConversations.mockResolvedValue([]);

    const { result } = renderHook(() => useStatisticsOverview("month"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.tasks.completion_rate).toBe(0);
    expect(result.current.data?.journal.current_streak).toBe(0);
    expect(result.current.data?.reading.pages_read).toBe(0);
    expect(result.current.data?.productivity.score).toBe(0);
  });
});

describe("useStatisticsTrends", () => {
  it("derives trend data for each domain", async () => {
    mockedListTasks.mockResolvedValue([createMockTask("completed"), createMockTask("pending")]);
    mockedListJournalRecent.mockResolvedValue([]);
    mockedListBooks.mockResolvedValue([]);
    mockedListConversations.mockResolvedValue([]);

    const { result } = renderHook(() => useStatisticsTrends("month"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toHaveLength(4);
    expect(result.current.data?.[0]?.domain).toBe("tasks");
    expect(result.current.data?.[0]?.metric).toBe("Tasks completed");
    // No fabricated history: the hub records no per-day data yet, so
    // trend rows carry a real current value and an empty point series.
    expect(result.current.data?.[0]?.points.length).toBe(0);
    expect(result.current.data?.[0]?.current).toBe(1);
    expect(result.current.data?.[0]?.direction).toBe("neutral");
  });
});

describe("useStatisticsInsights", () => {
  it("derives insights from the overview", async () => {
    mockedListTasks.mockResolvedValue([createMockTask("completed")]);
    mockedListJournalRecent.mockResolvedValue([]);
    mockedListBooks.mockResolvedValue([]);
    mockedListConversations.mockResolvedValue([]);

    const { result } = renderHook(() => useStatisticsInsights("month"), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toBeInstanceOf(Array);
  });
});

describe("useStatisticsTimeline", () => {
  it("derives a chronological activity timeline", async () => {
    mockedListTasks.mockResolvedValue([]);
    mockedListJournalRecent.mockResolvedValue([]);
    mockedListBooks.mockResolvedValue([]);
    mockedListConversations.mockResolvedValue([]);

    const { result } = renderHook(() => useStatisticsTimeline("month", 10), {
      wrapper: Wrapper,
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data).toBeInstanceOf(Array);
  });
});
