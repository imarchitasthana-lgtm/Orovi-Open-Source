import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { VoicePageInteractive } from "@/app/(app)/voice/voice-page-interactive";

describe("/voice page", () => {
  it("does not offer voice actions that are not connected", () => {
    render(<VoicePageInteractive />);
    expect(screen.getByText(/Voice actions are not connected/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /voice session/i })).not.toBeInTheDocument();
  });
  it("offers the working typed capture flow", () => {
    render(<VoicePageInteractive />);
    expect(screen.getByRole("link", { name: "Capture in writing" })).toHaveAttribute(
      "href",
      "/capture",
    );
  });
  it("offers AI chat without claiming voice support", () => {
    render(<VoicePageInteractive />);
    expect(screen.getByRole("link", { name: "Open AI chat" })).toHaveAttribute("href", "/chat");
  });
});
