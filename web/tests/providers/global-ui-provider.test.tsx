import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

import { GlobalUIProvider, useGlobalUI } from "@/components/providers/global-ui-provider";

import { KeyboardShortcutsHelp } from "@/components/layout/mobile-bottom-nav";

function Consumer() {
  const { isCommandPaletteOpen, toggleCommandPalette } = useGlobalUI();
  return (
    <button onClick={toggleCommandPalette}>
      {isCommandPaletteOpen ? "open" : "closed"}
    </button>
  );
}

function setup() {
  return render(
    <GlobalUIProvider>
      <Consumer />
    </GlobalUIProvider>,
  );
}

describe("GlobalUIProvider", () => {
  it("provides default closed states", () => {
    setup();
    expect(screen.getByRole("button")).toHaveTextContent("closed");
  });

  it("toggles the command palette", async () => {
    setup();
    screen.getByRole("button").click();
    await waitFor(() => {
      expect(screen.getByRole("button")).toHaveTextContent("open");
    });
  });
  it("keeps the command palette open when shortcut help is mounted", () => {
    render(<GlobalUIProvider><KeyboardShortcutsHelp /><Consumer /></GlobalUIProvider>);
    fireEvent.click(screen.getByRole("button", { name: "closed" }));
    expect(screen.getByRole("button", { name: "open" })).toBeInTheDocument();
  });

});
