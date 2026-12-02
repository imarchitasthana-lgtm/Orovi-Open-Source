import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import { VoiceConfirmationCard } from "@/components/voice/voice-confirmation-card";
import type { VoiceActionDescriptor } from "@/lib/voice/types";

const ACTION: VoiceActionDescriptor = {
  id: "voice_capture.task.create",
  label: "Capture task",
  description: "Add the transcript to your tasks.",
  icon: "ListTodo",
  confirmation: "confirm_once",
  captureKind: "task",
};

describe("VoiceConfirmationCard", () => {
  it("renders nothing when there is no proposed action", () => {
    const { container } = render(
      <VoiceConfirmationCard
        proposed={null}
        transcript=""
        level={null}
        onCommit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders the proposed action label + transcript quote", () => {
    render(
      <VoiceConfirmationCard
        proposed={ACTION}
        transcript="remind me to call mom"
        level="confirm_once"
        onCommit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText("Capture task")).toBeInTheDocument();
    expect(
      screen.getByText(/remind me to call mom/),
    ).toBeInTheDocument();
  });

  it("fires onCommit and onCancel from the right buttons", () => {
    const onCommit = vi.fn();
    const onCancel = vi.fn();
    render(
      <VoiceConfirmationCard
        proposed={ACTION}
        transcript="hi"
        level="confirm_explicit"
        onCommit={onCommit}
        onCancel={onCancel}
      />,
    );
    fireEvent.click(screen.getByTestId("voice-confirm-commit"));
    fireEvent.click(screen.getByTestId("voice-confirm-cancel"));
    expect(onCommit).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("exposes the confirmation level via data-confirmation", () => {
    const { rerender } = render(
      <VoiceConfirmationCard
        proposed={ACTION}
        transcript="hi"
        level="confirm_once"
        onCommit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("region", { name: /Confirm voice action/i }),
    ).toHaveAttribute("data-confirmation", "confirm_once");

    rerender(
      <VoiceConfirmationCard
        proposed={ACTION}
        transcript="hi"
        level="confirm_explicit"
        onCommit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("region", { name: /Confirm voice action/i }),
    ).toHaveAttribute("data-confirmation", "confirm_explicit");
  });
});
