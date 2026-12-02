import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { VoiceLauncher } from "@/components/voice/voice-launcher";

describe("VoiceLauncher", () => {
  it("renders an aria-labelled toggle that is not pressed by default", () => {
    render(<VoiceLauncher onClick={vi.fn()} />);
    const btn = screen.getByTestId("voice-launcher");
    expect(btn.tagName).toBe("BUTTON");
    expect(btn).toHaveAttribute("aria-label", "Start voice");
    expect(btn).toHaveAttribute("aria-pressed", "false");
    expect(btn).toHaveAttribute("data-state", "idle");
  });

  it("flips to the listening affordance when `isListening` is true", () => {
    render(<VoiceLauncher onClick={vi.fn()} isListening />);
    const btn = screen.getByTestId("voice-launcher");
    expect(btn).toHaveAttribute("aria-label", "Stop voice");
    expect(btn).toHaveAttribute("aria-pressed", "true");
    expect(btn).toHaveAttribute("data-state", "listening");
  });

  it("invokes onClick exactly once", () => {
    const onClick = vi.fn();
    render(<VoiceLauncher onClick={onClick} />);
    fireEvent.click(screen.getByTestId("voice-launcher"));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("disables the button when `disabled` is true", () => {
    render(<VoiceLauncher onClick={vi.fn()} disabled />);
    const btn = screen.getByTestId("voice-launcher");
    expect(btn).toBeDisabled();
  });

  it("supports a custom label suffix", () => {
    render(<VoiceLauncher onClick={vi.fn()} label="capture composer" />);
    expect(
      screen.getByRole("button", { name: /Start capture composer/ }),
    ).toBeInTheDocument();
  });
});
