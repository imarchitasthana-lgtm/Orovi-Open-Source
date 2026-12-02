import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

import { AuthProvider } from "@/components/providers/auth-provider";
import { RequireAuth } from "@/components/auth/require-auth";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const mockReadPrincipal = vi.fn();
vi.mock("@/lib/auth/session", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/session")>("@/lib/auth/session");
  return {
    ...actual,
    readPrincipal: () => mockReadPrincipal(),
    writeToken: vi.fn(),
    writePrincipal: vi.fn(),
    clearToken: vi.fn(),
  };
});

describe("RequireAuth", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    push.mockClear();
    mockReadPrincipal.mockClear();
    window.localStorage.setItem("orovi.session.token.v1", "hub-token");
    window.localStorage.setItem(
      "orovi.session.supabase.v1",
      JSON.stringify({ version: 1, access_token: "access", refresh_token: "refresh", expires_at: 4102444800, user: { id: "user-1" } }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("renders a loading state while the auth store hydrates", () => {
    mockReadPrincipal.mockReturnValue(null);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <RequireAuth>
            <span data-testid="protected">Protected</span>
          </RequireAuth>
        </AuthProvider>
      </QueryClientProvider>,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByTestId("protected")).not.toBeInTheDocument();
  });

  it("renders children when a principal exists", async () => {
    mockReadPrincipal.mockReturnValue({
      kind: "user",
      profile_id: "profile-1",
      household_id: null,
      user_id: "user-1",
      email: null,
      role: null,
      display_name: null,
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <RequireAuth>
            <span data-testid="protected">Protected</span>
          </RequireAuth>
        </AuthProvider>
      </QueryClientProvider>,
    );
    expect(await screen.findByTestId("protected")).toBeInTheDocument();
  });

  it("redirects unauthenticated users to /login", async () => {
    mockReadPrincipal.mockReturnValue(null);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <RequireAuth>
            <span data-testid="protected">Protected</span>
          </RequireAuth>
        </AuthProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(push).toHaveBeenCalledWith("/login"));
  });
});
