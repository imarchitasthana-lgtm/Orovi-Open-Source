import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { ChatContextPanel } from "@/app/chat/components/chat-context-panel";

describe("ChatContextPanel", () => {
  it("renders collapsed by default — only a Context toggle, no inspector chrome", () => {
    render(<ChatContextPanel />);

    expect(screen.getByRole("button", { name: /Context/i })).toBeInTheDocument();
    expect(screen.queryByLabelText("Context inspector")).not.toBeInTheDocument();
    expect(screen.queryByText("Memories")).not.toBeInTheDocument();
  });

  it("opens the context inspector on demand and closes it again", async () => {
    render(<ChatContextPanel />);

    await userEvent.click(screen.getByRole("button", { name: /Context/i }));

    expect(screen.getByLabelText("Context inspector")).toBeInTheDocument();
    expect(screen.getByText("Memories")).toBeInTheDocument();
    expect(screen.getByText("Tasks")).toBeInTheDocument();
    expect(screen.getByText("Journal")).toBeInTheDocument();
    expect(screen.getByText("Tools")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /Close context/i }));

    expect(screen.queryByLabelText("Context inspector")).not.toBeInTheDocument();
  });
});
