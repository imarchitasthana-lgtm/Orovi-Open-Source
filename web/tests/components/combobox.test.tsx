import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Combobox } from "@/components/ui/combobox";

describe("Combobox", () => {
  const options = [
    { value: "one", label: "Option One" },
    { value: "two", label: "Option Two" },
  ];

  it("selects an option via the popover", async () => {
    const handleChange = vi.fn();
    render(<Combobox options={options} onChange={handleChange} />);

    await userEvent.click(screen.getByRole("button", { expanded: false }));
    await userEvent.click(screen.getByText("Option Two"));

    expect(handleChange).toHaveBeenCalledWith("two");
  });

  it("filters options when typing", async () => {
    render(<Combobox options={options} />);
    await userEvent.click(screen.getByRole("button", { expanded: false }));
    await userEvent.type(screen.getByPlaceholderText("Search…"), "One");

    expect(screen.getByText("Option One")).toBeInTheDocument();
    expect(screen.queryByText("Option Two")).not.toBeInTheDocument();
  });
});
