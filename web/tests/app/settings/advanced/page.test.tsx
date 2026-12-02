import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AdvancedSettingsPage from "@/app/(app)/settings/advanced/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("AdvancedSettingsPage", () => {
  it("renders the advanced settings page", () => {
    render(
      <ToastProvider>
        <AdvancedSettingsPage />
      </ToastProvider>,
    );
    expect(screen.getByText("Advanced")).toBeInTheDocument();
    expect(screen.getByText("Reset local preferences")).toBeInTheDocument();
  });
});
