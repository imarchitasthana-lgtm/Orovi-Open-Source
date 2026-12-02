import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ChatComposer } from "@/app/chat/components/chat-composer";

describe("ChatComposer", () => {
  it("submits the trimmed message when Enter is pressed", async () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);

    const input = screen.getByRole("textbox");
    await userEvent.type(input, "Hello Orovi");
    await userEvent.keyboard("{Enter}");

    expect(onSend).toHaveBeenCalledWith("Hello Orovi");
  });

  it("inserts a newline on Shift+Enter", async () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);

    const input = screen.getByRole("textbox") as HTMLTextAreaElement;
    await userEvent.type(input, "Line one");
    await userEvent.keyboard("{Shift>}{Enter}{/Shift}");

    expect(onSend).not.toHaveBeenCalled();
    expect(input.value).toContain("\n");
  });

  it("disables input and shows a stop button while streaming", async () => {
    render(<ChatComposer onSend={vi.fn()} isStreaming />);

    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(screen.getByRole("button", { name: /Stop generation/i })).toBeInTheDocument();
  });

  it("renders a stop button while streaming and calls onStop when clicked", async () => {
    const onStop = vi.fn();
    render(<ChatComposer onSend={vi.fn()} isStreaming onStop={onStop} />);

    const stopButton = screen.getByRole("button", { name: /Stop generation/i });
    expect(stopButton).toBeInTheDocument();
    await userEvent.click(stopButton);
    expect(onStop).toHaveBeenCalled();
  });

  it("calls onStop when Escape is pressed while streaming", async () => {
    const onStop = vi.fn();
    render(<ChatComposer onSend={vi.fn()} isStreaming onStop={onStop} />);

    const input = screen.getByRole("textbox");
    fireEvent.keyDown(input, { key: "Escape" });

    expect(onStop).toHaveBeenCalled();
  });

  it("does not submit whitespace-only input", async () => {
    const onSend = vi.fn();
    render(<ChatComposer onSend={onSend} />);

    const input = screen.getByRole("textbox");
    await userEvent.type(input, "   ");
    await userEvent.keyboard("{Enter}");

    expect(onSend).not.toHaveBeenCalled();
  });
});
