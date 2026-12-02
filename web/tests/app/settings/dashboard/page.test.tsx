import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import DashboardSettingsPage from "@/app/(app)/settings/dashboard/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("DashboardSettingsPage", () => {
  it("renders the dashboard settings page", () => {
    render(
      <ToastProvider>
        <DashboardSettingsPage />
      </ToastProvider>,
    );
    expect(screen.getByRole("heading", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getAllByText("Default view").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Focus widget").length).toBeGreaterThan(0);
  });
});
