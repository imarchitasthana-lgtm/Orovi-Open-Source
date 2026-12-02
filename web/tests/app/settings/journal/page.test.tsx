import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import JournalSettingsPage from "@/app/(app)/settings/journal/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("JournalSettingsPage", () => {
  it("renders the journal settings page", () => {
    render(
      <ToastProvider>
        <JournalSettingsPage />
      </ToastProvider>,
    );
    expect(screen.getByText("Journal")).toBeInTheDocument();
    expect(screen.getByText("Autosave")).toBeInTheDocument();
  });
});
