import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ReadingSettingsPage from "@/app/(app)/settings/reading/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("ReadingSettingsPage", () => {
  it("renders the reading settings page", () => {
    render(
      <ToastProvider>
        <ReadingSettingsPage />
      </ToastProvider>,
    );
    expect(screen.getByText("Reading")).toBeInTheDocument();
    expect(
      screen.getByText(/reader and reading synchronization are not available/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });
});
