import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import SecuritySettingsPage from "@/app/(app)/settings/security/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("SecuritySettingsPage", () => {
  it("renders the security settings page", () => {
    render(
      <ToastProvider>
        <SecuritySettingsPage />
      </ToastProvider>,
    );
    expect(screen.getByText("Security")).toBeInTheDocument();
    expect(screen.getByText(/verified list of signed-in devices/)).toBeInTheDocument();
    expect(screen.queryByText("MacBook Pro")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /revoke/i })).not.toBeInTheDocument();
  });
});
