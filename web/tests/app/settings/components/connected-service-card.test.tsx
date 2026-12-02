import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Cloud } from "lucide-react";
import { describe, expect, it, vi } from "vitest";

import { ConnectedServiceCard } from "@/app/(app)/settings/components/connected-service-card";

const baseService = {
  id: "google",
  name: "Google",
  icon: <Cloud data-testid="service-icon" />,
  description: "Sync calendar events.",
  connected: false,
};

describe("ConnectedServiceCard", () => {
  it("calls onConnect when the connect button is clicked", async () => {
    const user = userEvent.setup();
    const onConnect = vi.fn();
    const onDisconnect = vi.fn();

    render(
      <ConnectedServiceCard
        service={baseService}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Connect/i }));
    expect(onConnect).toHaveBeenCalledWith("google");
    expect(onDisconnect).not.toHaveBeenCalled();
  });

  it("calls onDisconnect when the disconnect button is clicked", async () => {
    const user = userEvent.setup();
    const onConnect = vi.fn();
    const onDisconnect = vi.fn();

    render(
      <ConnectedServiceCard
        service={{ ...baseService, connected: true, lastSynced: "yesterday" }}
        onConnect={onConnect}
        onDisconnect={onDisconnect}
      />,
    );

    expect(screen.getByText("Connected")).toBeInTheDocument();
    expect(screen.getByText(/Last synced/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Disconnect/i }));
    expect(onDisconnect).toHaveBeenCalledWith("google");
    expect(onConnect).not.toHaveBeenCalled();
  });

  it("is disabled when the disabled prop is true", () => {
    render(
      <ConnectedServiceCard
        service={baseService}
        onConnect={vi.fn()}
        onDisconnect={vi.fn()}
        disabled
      />,
    );

    expect(screen.getByRole("button", { name: /Connect/i })).toBeDisabled();
  });
});
