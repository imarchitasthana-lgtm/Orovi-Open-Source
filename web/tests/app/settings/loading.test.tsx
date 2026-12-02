import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SettingsLoading from "@/app/(app)/settings/loading";

describe("SettingsLoading", () => {
  it("renders the loading state", () => {
    render(<SettingsLoading />);
    expect(screen.getByText("Loading settings…")).toBeInTheDocument();
    expect(screen.getByText("Preparing your preferences.")).toBeInTheDocument();
  });
});
