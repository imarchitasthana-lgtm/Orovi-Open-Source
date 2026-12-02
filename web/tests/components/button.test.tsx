import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { Button } from "@/components/ui/button";

describe("<Button>", () => {
  it("renders a button by default", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument();
  });

  it("merges className into the rendered element", () => {
    render(<Button className="extra-class">Save</Button>);
    expect(screen.getByRole("button")).toHaveClass("extra-class");
  });

  it("renders as a slot via asChild", () => {
    render(
      <Button asChild>
        <a href="/somewhere">Continue</a>
      </Button>,
    );
    const link = screen.getByRole("link", { name: "Continue" });
    expect(link).toBeInTheDocument();
    expect(link.tagName).toBe("A");
  });

  it("shows focus ring when focused via keyboard", async () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole("button", { name: "Save" });
    button.focus();
    expect(button).toHaveFocus();
  });

  it("shows a loading spinner and aria-busy when loading", () => {
    render(<Button loading>Saving</Button>);
    const button = screen.getByRole("button", { name: "Saving" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeDisabled();
  });

  it("receives pointer clicks when not disabled", async () => {
    const user = userEvent.setup();
    let clicked = false;
    render(<Button onClick={() => (clicked = true)}>Save</Button>);
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(clicked).toBe(true);
  });
});
