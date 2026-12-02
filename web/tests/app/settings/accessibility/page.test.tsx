import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SettingsProvider } from "@/components/providers/settings-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import AccessibilitySettingsPage from "@/app/(app)/settings/accessibility/page";

describe("AccessibilitySettingsPage", () => {
  it("renders the accessibility settings page", () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <AccessibilitySettingsPage />
        </SettingsProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText("Accessibility")).toBeInTheDocument();
    expect(screen.getByText("Reduce motion")).toBeInTheDocument();
    expect(screen.getByText("High contrast")).toBeInTheDocument();
    expect(screen.getByText("Font scale")).toBeInTheDocument();
  });
});
