import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SettingsStatusTile } from "@/app/(app)/settings/components/settings-status-tile";

describe("SettingsStatusTile", () => {
  it("renders label, value, detail, and tone caption", () => {
    render(
      <SettingsStatusTile
        label="AI core"
        value="Local · active"
        detail="Concise tone · Structured planning."
        tone="healthy"
        href="/settings/ai"
      />,
    );
    expect(screen.getByText("AI core")).toBeInTheDocument();
    expect(screen.getByText("Local · active")).toBeInTheDocument();
    expect(screen.getByText(/Concise tone/)).toBeInTheDocument();
    expect(screen.getByText("Healthy")).toBeInTheDocument();
  });

  it("is a link to the supplied href with an aria-label that includes the value", () => {
    render(
      <SettingsStatusTile
        label="Sync"
        value="Connected"
        detail="…"
        tone="healthy"
        href="/settings/data-ownership"
      />,
    );
    const link = screen.getByRole("link", { name: /Sync: Connected/ });
    expect(link).toHaveAttribute("href", "/settings/data-ownership");
  });

  it("renders the attention caption for the offline tone", () => {
    render(
      <SettingsStatusTile
        label="Sync"
        value="Offline"
        detail="…"
        tone="attention"
        href="/settings/data-ownership"
      />,
    );
    expect(screen.getByText("Attention")).toBeInTheDocument();
  });

  it("data-tone attribute matches the supplied tone", () => {
    render(
      <SettingsStatusTile
        label="Storage"
        value="Healthy"
        detail="…"
        tone="warning"
        href="/settings/data-ownership"
      />,
    );
    const link = screen.getByRole("link", { name: /Storage: Healthy/ });
    expect(link).toHaveAttribute("data-tone", "warning");
  });
});
