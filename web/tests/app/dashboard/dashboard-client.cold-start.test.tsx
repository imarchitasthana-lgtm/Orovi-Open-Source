import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

// Module-scope mocks — registered before the import of `DashboardClient`
// so the cold-start assertions don't collide with the populated dataset
// mocks in `dashboard-client.test.tsx`. Split into its own file so each
// suite owns its own mock state without `vi.resetModules` gymnastics.
vi.mock("@/hooks/use-dashboard", () => ({
  useHealth: () => ({ data: undefined, isLoading: false, error: null }),
  useAiHealth: () => ({ data: undefined, isLoading: false, error: null }),
  useTasks: () => ({ data: [], isLoading: false, error: null }),
}));
vi.mock("@/hooks/use-journal", () => ({
  useJournalToday: () => ({ data: undefined, isLoading: false, error: null }),
  useJournalRecent: () => ({ data: [], isLoading: false, error: null }),
}));
vi.mock("@/hooks/use-reading", () => ({
  useBooks: () => ({ data: [], isLoading: false, error: null }),
}));
vi.mock("@/hooks/use-tasks", () => ({
  useTasks: () => ({ data: [], isLoading: false, error: null }),
}));

import { DashboardClient } from "@/app/(app)/dashboard/dashboard-client";
import { AuthProvider } from "@/components/providers/auth-provider";
import { Wrapper } from "@/tests/wrapper";

describe("DashboardClient — cold start", () => {
  it("renders the welcome hero when no data is present", () => {
    render(
      <Wrapper>
        <AuthProvider>
          <DashboardClient />
        </AuthProvider>
      </Wrapper>,
    );
    expect(screen.getByTestId("empty-dashboard")).toBeInTheDocument();
  });
});
