import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SaveStatusIndicator } from "@/app/(app)/settings/components/save-status-indicator";

describe("SaveStatusIndicator", () => {
  it("renders nothing when status is idle", () => {
    const { container } = render(<SaveStatusIndicator status="idle" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders saving state", () => {
    render(<SaveStatusIndicator status="saving" />);
    expect(screen.getByText("Saving…")).toBeInTheDocument();
  });

  it("renders saved state", () => {
    render(<SaveStatusIndicator status="saved" />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("renders error state", () => {
    render(<SaveStatusIndicator status="error" />);
    expect(screen.getByText("Save failed")).toBeInTheDocument();
  });
});
