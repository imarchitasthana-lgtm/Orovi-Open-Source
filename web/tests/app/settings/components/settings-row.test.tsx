import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SettingsRow } from "@/app/(app)/settings/components/settings-row";

describe("SettingsRow", () => {
  it("renders the label and description", () => {
    render(
      <SettingsRow
        label="Theme"
        description="Choose a color scheme."
        control={<input type="checkbox" aria-label="theme switch" />}
      />,
    );

    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByText("Choose a color scheme.")).toBeInTheDocument();
  });

  it("binds the label to the control via htmlFor", () => {
    render(
      <SettingsRow
        label="Notifications"
        description="Receive alerts."
        htmlFor="notifications-switch"
        control={<input id="notifications-switch" type="checkbox" />}
      />,
    );

    const label = screen.getByText("Notifications");
    expect(label.tagName).toBe("LABEL");
    expect(label).toHaveAttribute("for", "notifications-switch");
  });

  it("renders the provided control", () => {
    render(
      <SettingsRow
        label="Airplane mode"
        control={<button type="button">Toggle</button>}
      />,
    );

    expect(screen.getByRole("button", { name: "Toggle" })).toBeInTheDocument();
  });
});
