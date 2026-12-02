import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

// useVoiceCapture looks for window.SpeechRecognition — keep the
// hook's `supported = false` path so SSR + jsdom agree.
vi.mock("next/link", () => ({
  default: ({ children, href, ...rest }: { children: React.ReactNode; href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { VoiceOverlay } from "@/components/voice/voice-overlay";

describe("VoiceOverlay", () => {
  it("renders the state indicator chip + dismiss button", () => {
    render(<VoiceOverlay onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: /Voice session/i })).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Close voice session/i })).toBeInTheDocument();
  });

  it("calls onClose when the dismiss button is pressed", () => {
    const onClose = vi.fn();
    render(<VoiceOverlay onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: /Close voice session/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows the privacy card + history card footers", () => {
    render(<VoiceOverlay onClose={vi.fn()} />);
    expect(screen.getByTestId("voice-privacy-card")).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: /Voice history/i }),
    ).toBeInTheDocument();
  });
});
