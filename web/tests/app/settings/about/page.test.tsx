import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import AboutSettingsPage from "@/app/(app)/settings/about/page";

describe("AboutSettingsPage", () => {
  it("renders the about page", () => {
    render(<AboutSettingsPage />);
    expect(screen.getByText("About Orovi")).toBeInTheDocument();
    expect(screen.getByText("Orovi v1.3.0")).toBeInTheDocument();
  });
});
