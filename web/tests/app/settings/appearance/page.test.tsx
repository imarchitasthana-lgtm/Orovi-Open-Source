import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SettingsProvider } from "@/components/providers/settings-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import AppearanceSettingsPage from "@/app/(app)/settings/appearance/page";

describe("AppearanceSettingsPage", () => {
  it("renders the appearance settings page", () => {
    render(
      <ThemeProvider>
        <SettingsProvider>
          <AppearanceSettingsPage />
        </SettingsProvider>
      </ThemeProvider>,
    );

    expect(screen.getByText("Appearance")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Theme" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Density" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Font scale" })).toBeInTheDocument();
  });
});
