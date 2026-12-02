import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, afterEach } from "vitest";

import { AuthProvider } from "@/components/providers/auth-provider";
import ProfileSettingsPage from "@/app/(app)/settings/profile/page";

describe("ProfileSettingsPage", () => {
  afterEach(() => {
    window.localStorage.removeItem("orovi.session.principal.v1");
    window.localStorage.removeItem("orovi.session.token.v1");
  });

  it("renders the profile settings page", () => {
    window.localStorage.setItem(
      "orovi.session.principal.v1",
      JSON.stringify({
        kind: "user",
        profile_id: "p1",
        household_id: null,
        user_id: "u1",
        email: "alex@example.com",
        display_name: "Alex",
        role: null,
      }),
    );
    window.localStorage.setItem("orovi.session.token.v1", "hub-token");
    window.localStorage.setItem(
      "orovi.session.supabase.v1",
      JSON.stringify({ version: 1, access_token: "access", refresh_token: "refresh", expires_at: 4102444800, user: { id: "u1" } }),
    );

    render(
      <QueryClientProvider client={new QueryClient()}>
        <AuthProvider>
          <ProfileSettingsPage />
        </AuthProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("Profile")).toBeInTheDocument();
    expect(screen.getByText("Alex")).toBeInTheDocument();
    expect(screen.getByText("alex@example.com")).toBeInTheDocument();
  });
});
