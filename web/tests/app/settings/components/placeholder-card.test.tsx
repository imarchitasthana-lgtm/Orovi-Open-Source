import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PlaceholderCard } from "@/app/(app)/settings/components/placeholder-card";

describe("PlaceholderCard", () => {
  it("renders the title, description, and feedback ID", () => {
    render(
      <PlaceholderCard
        title="Sessions"
        description="Manage active sessions."
        feedbackId="B-54"
      />,
    );

    expect(screen.getByText("Sessions")).toBeInTheDocument();
    expect(screen.getByText("Manage active sessions.")).toBeInTheDocument();
    expect(screen.getByText("B-54")).toBeInTheDocument();
  });

  it("renders child content", () => {
    render(
      <PlaceholderCard
        title="Export"
        description="Export your data."
        feedbackId="B-58"
      >
        <button type="button">Request</button>
      </PlaceholderCard>,
    );

    expect(screen.getByRole("button", { name: "Request" })).toBeInTheDocument();
  });
});
