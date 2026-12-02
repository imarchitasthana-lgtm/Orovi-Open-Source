import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import SettingsError from "@/app/(app)/settings/error";

describe("SettingsError", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });
  it("renders the error message and calls reset on retry", async () => {
    const user = userEvent.setup();
    const reset = vi.fn();
    const error = new Error("Something failed");

    render(<SettingsError error={error} reset={reset} />);

    expect(screen.getByText("Couldn’t load settings")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Try again/i }));
    expect(reset).toHaveBeenCalled();
  });

  it("shows the error stack in development", () => {
    vi.stubEnv("NODE_ENV", "development");
    const error = new Error("Dev details");

    render(<SettingsError error={error} reset={vi.fn()} />);

    expect(screen.getByText("Dev details")).toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it("hides the error stack in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    const error = new Error("Prod details");

    render(<SettingsError error={error} reset={vi.fn()} />);

    expect(screen.queryByText("Prod details")).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });
});
