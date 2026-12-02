import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SecuritySessionRow } from "@/app/(app)/settings/components/security-session-row";

describe("SecuritySessionRow", () => {
  it("renders session details", () => {
    render(
      <SecuritySessionRow
        session={{
          id: "1",
          deviceName: "MacBook Pro",
          deviceType: "desktop",
          location: "New York, USA",
          lastActive: "2 hours ago",
        }}
        onRevoke={vi.fn()}
      />,
    );

    expect(screen.getByText("MacBook Pro")).toBeInTheDocument();
    expect(screen.getByText(/New York/i)).toBeInTheDocument();
    expect(screen.getByText(/2 hours ago/i)).toBeInTheDocument();
  });

  it("disables revoke for the current session", () => {
    render(
      <SecuritySessionRow
        session={{
          id: "1",
          deviceName: "This device",
          deviceType: "tablet",
          lastActive: "now",
          isCurrent: true,
        }}
        onRevoke={vi.fn()}
      />,
    );

    expect(screen.getByText("Current")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Revoke/i })).toBeDisabled();
  });

  it("calls onRevoke when the revoke button is clicked", async () => {
    const user = userEvent.setup();
    const onRevoke = vi.fn();

    render(
      <SecuritySessionRow
        session={{
          id: "1",
          deviceName: "iPhone",
          deviceType: "mobile",
          lastActive: "1 day ago",
        }}
        onRevoke={onRevoke}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Revoke/i }));
    expect(onRevoke).toHaveBeenCalledWith("1");
  });
});
