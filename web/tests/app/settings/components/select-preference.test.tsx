import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SelectPreference } from "@/app/(app)/settings/components/select-preference";

describe("SelectPreference", () => {
  const options = [
    { value: "a", label: "Option A" },
    { value: "b", label: "Option B" },
  ];

  it("renders the label and current value", () => {
    render(
      <SelectPreference
        label="Theme"
        description="Choose a theme."
        value="a"
        options={options}
        onValueChange={() => {}}
      />,
    );

    expect(screen.getByText("Theme")).toBeInTheDocument();
    expect(screen.getByText("Option A")).toBeInTheDocument();
  });

  it("calls onValueChange when an option is selected", async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();

    render(
      <SelectPreference
        label="Language"
        value="a"
        options={options}
        onValueChange={onValueChange}
      />,
    );

    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByText("Option B"));
    expect(onValueChange).toHaveBeenCalledWith("b");
  });
});
