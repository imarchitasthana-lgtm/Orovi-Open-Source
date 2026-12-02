import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { VoiceStateIndicator } from "@/components/voice/voice-state-indicator";

describe("VoiceStateIndicator", () => {
  it("renders the canonical label for every state", () => {
    const states = [
      ["ready", "Ready"],
      ["listening", "Listening"],
      ["processing", "Processing"],
      ["thinking", "Thinking"],
      ["responding", "Responding"],
      ["completed", "Done"],
      ["error", "Voice error"],
    ] as const;
    for (const [state, label] of states) {
      const { unmount } = render(<VoiceStateIndicator state={state} />);
      const chip = screen.getByRole("status");
      expect(chip).toHaveAttribute("data-state", state);
      expect(chip).toHaveTextContent(label);
      unmount();
    }
  });

  it("data-tone attribute matches the state's tone bucket", () => {
    const { rerender } = render(<VoiceStateIndicator state="ready" />);
    const chip = screen.getByRole("status");
    expect(chip).toHaveAttribute("data-tone", "idle");

    rerender(<VoiceStateIndicator state="error" />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "alert");

    rerender(<VoiceStateIndicator state="completed" />);
    expect(screen.getByRole("status")).toHaveAttribute("data-tone", "ok");
  });
});
