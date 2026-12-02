/**
 * Orovi — WidgetShell tests.
 *
 * Verifies the universal chrome renders correctly in both
 * editing and non-editing modes, and that the menu callbacks fire
 * for size / priority / hide / remove.
 */

import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

import { WidgetShell } from "@/components/dashboard/widget-shell";
import type { WidgetInstance } from "@/lib/widgets/types";

function widget(): WidgetInstance {
  return {
    id: "w-1",
    kind: "today_focus",
    size: "standard",
    priority: "normal",
    position: { col: 0, width: 6, height: 2 },
    hidden: false,
  };
}

describe("<WidgetShell>", () => {
  it("renders the widget label in the header", () => {
    render(
      <WidgetShell widget={widget()} editing={false}>
        <p>child content</p>
      </WidgetShell>,
    );
    expect(screen.getByText("Today's focus")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /open.*menu/i })).toBeNull();
  });

  it("hides chrome collapse in non-editing mode but keeps the label", () => {
    render(
      <WidgetShell widget={widget()} editing={false}>
        <p>calm body</p>
      </WidgetShell>,
    );
    expect(screen.getByText("Today's focus")).toBeTruthy();
    expect(screen.queryByText(/high/i)).toBeNull();
  });

  it("opens the menu in editing mode and fires onResize", () => {
    const onResize = vi.fn();
    render(
      <WidgetShell
        widget={widget()}
        editing
        onResize={onResize}
      >
        <p>child</p>
      </WidgetShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: /open today's focus menu/i }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /^Hero$/ }));
    expect(onResize).toHaveBeenCalledWith("hero");
  });

  it("fires onPriority, onHide, and onRemove from the menu", () => {
    const onPriority = vi.fn();
    const onHide = vi.fn();
    const onRemove = vi.fn();
    render(
      <WidgetShell
        widget={widget()}
        editing
        onPriority={onPriority}
        onHide={onHide}
        onRemove={onRemove}
      >
        <p>child</p>
      </WidgetShell>,
    );
    fireEvent.click(screen.getByRole("button", { name: /open today's focus menu/i }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /^Spotlight$/ }));
    expect(onPriority).toHaveBeenCalledWith("spotlight");
    fireEvent.click(screen.getByRole("menuitem", { name: /hide widget/i }));
    expect(onHide).toHaveBeenCalled();
    // Reopen for the remove click
    fireEvent.click(screen.getByRole("button", { name: /open today's focus menu/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /remove widget/i }));
    expect(onRemove).toHaveBeenCalled();
  });
});
