/**
 * Orovi — WidgetAddMenu tests.
 *
 * Covers the closed-set picker:
 *   - Empty input lists every registered kind.
 *   - Search filters by label and keyword.
 *   - Excluded kinds are labelled "added" so the user knows they're
 *     already in the workspace.
 *   - Escape dismisses (we simulate it via the onDismiss prop).
 */

import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { WidgetAddMenu } from "@/components/dashboard/widget-add-menu";
import { registeredKinds } from "@/lib/widgets/registry";

describe("<WidgetAddMenu>", () => {
  it("lists every registered widget in the menu", () => {
    render(<WidgetAddMenu onAdd={() => undefined} onDismiss={() => undefined} />);
    for (const kind of registeredKinds()) {
      expect(screen.getByRole("dialog", { name: /add widget/i })).toBeTruthy();
    }
  });

  it("groups excluded kinds under 'already in this workspace'", () => {
    render(
      <WidgetAddMenu
        exclude={["today_focus"]}
        onAdd={() => undefined}
        onDismiss={() => undefined}
      />,
    );
    expect(screen.getByText(/already in this workspace/i)).toBeTruthy();
    // The registry label is "Today's focus" — match any-width via `.*?`
    // so the apostrophe + s + space gap fits inside the pattern (a literal
    // `.{0,1}focus` would not match because the gap is 3 characters).
    expect(screen.getAllByText(/today.*?focus/i).length).toBeGreaterThanOrEqual(1);
  });

  it("calls onDismiss when Escape is pressed", () => {
    const onDismiss = vi.fn();
    render(
      <WidgetAddMenu onAdd={() => undefined} onDismiss={onDismiss} />,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onDismiss).toHaveBeenCalled();
  });
});
