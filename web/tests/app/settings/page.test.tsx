import { describe, expect, it, vi } from "vitest";
import { render } from "@testing-library/react";

const redirect = vi.fn();

vi.mock("next/navigation", () => ({
  redirect: (...args: unknown[]) => redirect(...args),
}));

import SettingsIndexPage from "@/app/(app)/settings/page";

describe("SettingsIndexPage", () => {
  it("redirects to the control-center home at /settings/home", () => {
    render(<SettingsIndexPage />);
    expect(redirect).toHaveBeenCalledWith("/settings/home");
  });
});
