import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useState } from "react";

import { SearchInput } from "@/components/ui/search-input";

function StatefulSearchInput() {
  const [value, setValue] = useState("");
  return <SearchInput value={value} onChange={setValue} />;
}

describe("SearchInput", () => {
  it("calls onChange when typing", async () => {
    const handleChange = vi.fn();
    const onChange = (value: string) => {
      handleChange(value);
    };
    render(<SearchInput value="" onChange={onChange} />);

    await userEvent.type(screen.getByRole("searchbox"), "hello");
    expect(handleChange).toHaveBeenCalled();
  });

  it("updates value when used as a controlled input", async () => {
    render(<StatefulSearchInput />);

    await userEvent.type(screen.getByRole("searchbox"), "hello");
    expect(screen.getByRole("searchbox")).toHaveValue("hello");
  });

  it("shows a clear button when there is value", async () => {
    const handleChange = vi.fn();
    const handleClear = vi.fn();
    render(<SearchInput value="query" onChange={handleChange} onClear={handleClear} />);

    const clear = screen.getByLabelText("Clear search");
    await userEvent.click(clear);
    expect(handleClear).toHaveBeenCalled();
    expect(handleChange).toHaveBeenLastCalledWith("");
  });
});
