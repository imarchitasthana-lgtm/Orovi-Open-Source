import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { TogglePreference } from "@/app/(app)/settings/components/toggle-preference";

describe("TogglePreference", () => {
  it("renders the label and description", () => {
    render(
      <TogglePreference
        label="Dark mode"
        description="Use a dark theme."
        checked={false}
        onCheckedChange={() => {}}
      />,
    );

    expect(screen.getByText("Dark mode")).toBeInTheDocument();
    expect(screen.getByText("Use a dark theme.")).toBeInTheDocument();
  });

  it("calls onCheckedChange when toggled", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();

    render(
      <TogglePreference
        label="Notifications"
        checked={false}
        onCheckedChange={onCheckedChange}
      />,
    );

    await user.click(screen.getByRole("switch"));
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});
