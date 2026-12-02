import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { DashboardClient } from "@/app/(app)/dashboard/dashboard-client";
import { AuthProvider } from "@/components/providers/auth-provider";
import { Wrapper } from "@/tests/wrapper";

vi.mock("@/hooks/use-dashboard", () => ({
  useHealth: () => ({ data: { status: "ok" }, isLoading: false, error: null }),
  useAiHealth: () => ({ data: { reachable: true }, isLoading: false, error: null }),
  useTasks: () => ({
    data: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        household_id: "550e8400-e29b-41d4-a716-446655440001",
        owner_id: "550e8400-e29b-41d4-a716-446655440002",
        created_by_id: "550e8400-e29b-41d4-a716-446655440002",
        assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
        title: "Finish dashboard redesign",
        description: null,
        task_type: "deep-work",
        priority: "high",
        status: "in_progress",
        deadline: "2099-01-01T00:00:00Z",
        estimated_minutes: 60,
        progress_percent: 40,
        recurrence_freq: "none",
        completed_at: null,
        subtasks: [],
      },
    ],
    isLoading: false,
    error: null,
  }),
}));

vi.mock("@/hooks/use-journal", () => ({
  useJournalToday: () => ({
    data: {
      id: "550e8400-e29b-41d4-a716-446655440000",
      profile_id: "550e8400-e29b-41d4-a716-446655440001",
      entry_date: "2026-07-28",
      content: "Today I focused on the dashboard redesign.",
      content_format: "markdown",
      revision_id: 1,
      tags: null,
      entry_metadata: null,
      extraction_status: "completed",
      extraction_run_at: null,
      created_at: "2026-07-28T08:00:00Z",
      updated_at: "2026-07-28T08:00:00Z",
    },
    isLoading: false,
    error: null,
  }),
  useJournalRecent: () => ({
    data: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        profile_id: "550e8400-e29b-41d4-a716-446655440001",
        entry_date: "2026-07-28",
        content: "Today I focused on the dashboard redesign.",
        content_format: "markdown",
        revision_id: 1,
        tags: null,
        entry_metadata: null,
        extraction_status: "completed",
        extraction_run_at: null,
        created_at: "2026-07-28T08:00:00Z",
        updated_at: "2026-07-28T08:00:00Z",
      },
    ],
    isLoading: false,
    error: null,
  }),
}));

vi.mock("@/hooks/use-reading", () => ({
  useBooks: () => ({
    data: [
      {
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
      },
    ],
    isLoading: false,
    error: null,
  }),
}));

vi.mock("@/hooks/use-tasks", () => ({
  useTasks: () => ({
    data: [
      {
        id: "550e8400-e29b-41d4-a716-446655440000",
        household_id: "550e8400-e29b-41d4-a716-446655440001",
        owner_id: "550e8400-e29b-41d4-a716-446655440002",
        created_by_id: "550e8400-e29b-41d4-a716-446655440002",
        assigned_to_id: "550e8400-e29b-41d4-a716-446655440002",
        title: "Finish dashboard redesign",
        description: null,
        task_type: "deep-work",
        priority: "high",
        status: "in_progress",
        deadline: "2099-01-01T00:00:00Z",
        estimated_minutes: 60,
        progress_percent: 40,
        recurrence_freq: "none",
        completed_at: null,
        subtasks: [],
      },
    ],
    isLoading: false,
    error: null,
  }),
}));

function renderDashboard() {
  return render(
    <Wrapper>
      <AuthProvider>
        <DashboardClient />
      </AuthProvider>
    </Wrapper>,
  );
}

describe("DashboardClient (redesigned)", () => {
  it("renders the greeting, AI insight, focus, metrics, and quick actions when data is present", () => {
    renderDashboard();
    expect(screen.getByText("Mission control")).toBeInTheDocument();
    expect(screen.getByTestId("ai-insight-card")).toBeInTheDocument();
    expect(screen.getByTestId("today-focus")).toBeInTheDocument();
    expect(screen.getByTestId("smart-metrics")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Journal entries widget" })).toBeInTheDocument();
    expect(screen.getByTestId("active-areas")).toBeInTheDocument();
    expect(screen.getByTestId("quick-actions")).toBeInTheDocument();
  });
});

// Cold-start coverage moved to
// `tests/app/dashboard/dashboard-client.cold-start.test.tsx` — it owns
// its own module-scope mocks, so we don't need a placeholder block here.
