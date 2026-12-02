import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import { GlobalUIProvider, useGlobalUI } from "@/components/providers/global-ui-provider";
import { CommandPalette } from "@/components/ui/command-palette";
import { Wrapper } from "@/tests/wrapper";

import { writePrincipal } from "@/lib/auth/session";

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({ principal: { profile_id: "palette-test-account" }, ready: true }),
}));
beforeEach(() => {
  writePrincipal({ kind: "user", profile_id: "palette-test-account", household_id: null,
    user_id: "palette-test-account", email: "palette@example.invalid", role: "member", display_name: "Test" });
});

vi.mock("next/navigation", () => ({
  useRouter: vi.fn(),
}));

/**
 * The palette renders whatever the API layer returns, so this test
 * stubs the API boundary (not a client-side index) with one sample hit.
 */
vi.mock("@/lib/api/search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api/search")>();
  const reviewHit = {
    id: "task-review",
    title: "Review Q3 goals",
    subtitle: "project",
    category: "Tasks",
    icon: "CheckCircle2",
    status: "pending",
    preview: "Compare current progress against the objectives set in June.",
    href: "/tasks/task-review",
  };
  return {
    ...actual,
    searchGlobal: vi.fn(async (query: string) =>
      query.includes("review")
        ? { groups: [{ category: "Tasks", items: [reviewHit] }], total: 1 }
        : { groups: [], total: 0 },
    ),
  };
});

function TestWrapper({ children }: { children: ReactNode }) {
  return (
    <Wrapper>
      <GlobalUIProvider>{children}</GlobalUIProvider>
    </Wrapper>
  );
}

function OpenButton() {
  const { openCommandPalette } = useGlobalUI();
  return <button onClick={openCommandPalette}>Open search</button>;
}

describe("CommandPalette", () => {
  it("opens via the hotkey and focuses the search input", async () => {
    // Simulate a macOS platform so the documented `mod+k` chord resolves to cmd+k.
    const platformSpy = vi.spyOn(window.navigator, "platform", "get").mockReturnValue("MacIntel");

    render(
      <TestWrapper>
        <CommandPalette />
      </TestWrapper>,
    );

    await userEvent.keyboard("{Meta>}k{/Meta}");

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByLabelText("Search")).toHaveFocus();

    platformSpy.mockRestore();
  });

  it("surfaces quick actions and the favorites teaser when the query is empty", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    expect(screen.getByText("Quick actions")).toBeInTheDocument();
    expect(screen.getByText("Create task")).toBeInTheDocument();
    expect(screen.getByText("Open settings")).toBeInTheDocument();

    // No invented defaults: pinned/frequent sections only appear after
    // the user actually pins or opens items.
    expect(screen.queryByText("Pinned")).not.toBeInTheDocument();
    expect(screen.queryByText("Frequent")).not.toBeInTheDocument();

    expect(screen.getByText(/Favorites/)).toBeInTheDocument();
    expect(screen.getByText(/coming soon/)).toBeInTheDocument();
  });

  it("shows backend-driven search results after typing a query", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    const input = await waitFor(() => screen.getByLabelText("Search"));
    await userEvent.type(input, "review");

    await waitFor(() => {
      // The hub-shaped result renders as a selectable option under its
      // category, and the footer reports the total result count.
      expect(screen.getByRole("option", { name: /Review Q3 goals/ })).toBeInTheDocument();
      expect(screen.getByText("1 result")).toBeInTheDocument();
    }, { timeout: 5000 });
  });

  it("navigates to a selected result and persists it to recent searches", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>);

    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    const input = await waitFor(() => screen.getByLabelText("Search"));
    await userEvent.type(input, "review");

    // Select the task result. The find+click+assert all run inside the
    // waitFor so a mid-render node swap never strands the click on a
    // detached element (the mock search latency races under parallel load).
    await waitFor(
      () => {
        const item = screen.getByRole("option", { name: /Review Q3 goals/ });
        fireEvent.click(item);
        expect(push).toHaveBeenCalledWith("/tasks/task-review");
      },
      { timeout: 5000 },
    );

    // Re-open and verify the hit is now in Recent.
    screen.getByText("Open search").click();
    await waitFor(
      () => {
        expect(screen.getByText("Recent")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );
    const recentGroup = screen.getByText("Recent").closest("[cmdk-group]") as HTMLElement;
    expect(recentGroup).toBeInTheDocument();
    expect(within(recentGroup).getByRole("option", { name: /Review Q3 goals/ })).toBeInTheDocument();
  });

  it("shows an empty state when the query returns no results", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    const input = await waitFor(() => screen.getByLabelText("Search"));
    await userEvent.type(input, "xyz-no-match");

    await waitFor(() => {
      expect(screen.getByText("No results found")).toBeInTheDocument();
    });
  });

  it("closes on Escape", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    await userEvent.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("updates the preview panel when the active item changes", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    // With AI commands now leading the list, the first item is
    // already selected on open. Arrow-down once should move the
    // active item to the second AI command ("What should I do
    // next?") and the preview text should reflect that.
    await userEvent.keyboard("{ArrowDown}");

    await waitFor(() => {
      expect(
        screen.getByText(/Run this command to navigate to what should i do next/i),
      ).toBeInTheDocument();
    });
  });

  it("executes a quick action and adds it to recent commands", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>);

    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();

    const item = await waitFor(() => screen.getByRole("option", { name: /Create task/ }));
    fireEvent.click(item);

    expect(push).toHaveBeenCalledWith("/tasks/new");

    // Re-open and verify the command is now in Recent commands.
    screen.getByText("Open search").click();
    await waitFor(() => {
      expect(screen.getByText("Recent commands")).toBeInTheDocument();
    });
    const recentGroup = screen.getByText("Recent commands").closest("[cmdk-group]") as HTMLElement;
    expect(recentGroup).toBeInTheDocument();
    expect(within(recentGroup).getByRole("option", { name: /Create task/ })).toBeInTheDocument();
  });

  it("clears recent searches via the keyboard-accessible clear action", async () => {
    const push = vi.fn();
    vi.mocked(useRouter).mockReturnValue({ push } as unknown as ReturnType<typeof useRouter>);

    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    // Trigger a recent search first.
    screen.getByText("Open search").click();
    const input = await waitFor(() => screen.getByLabelText("Search"));
    await userEvent.type(input, "review");
    // Select the task result (retry until the click lands on a live node
    // so the recent-search write below actually persists).
    await waitFor(
      () => {
        const result = screen.getByRole("option", { name: /Review Q3 goals/ });
        fireEvent.click(result);
        expect(push).toHaveBeenCalledWith("/tasks/task-review");
      },
      { timeout: 5000 },
    );

    // Re-open and clear recent searches.
    screen.getByText("Open search").click();
    await waitFor(
      () => {
        expect(screen.getByText("Recent")).toBeInTheDocument();
      },
      { timeout: 5000 },
    );

    const clear = screen.getByRole("option", { name: /Clear recent/ });
    expect(clear).toBeInTheDocument();
    fireEvent.click(clear);

    await waitFor(() => {
      expect(screen.queryByText("Recent")).not.toBeInTheDocument();
    });
  });

  it("announces preview panel changes to screen readers", async () => {
    render(
      <TestWrapper>
        <CommandPalette />
        <OpenButton />
      </TestWrapper>,
    );

    screen.getByText("Open search").click();
    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    const preview = screen.getByLabelText(/Preview/);
    expect(preview).toHaveAttribute("aria-live", "polite");
    expect(preview).toHaveAttribute("aria-atomic", "true");
  });
});
