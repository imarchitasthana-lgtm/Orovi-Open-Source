import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import ConnectedServicesPage from "@/app/(app)/settings/connected-services/page";
import { ToastProvider } from "@/components/providers/toast-provider";

describe("ConnectedServicesPage", () => {
  it("renders the connected services page", () => {
    render(
      <ToastProvider>
        <ConnectedServicesPage />
      </ToastProvider>,
    );
    expect(screen.getByText("Connected Services")).toBeInTheDocument();
    expect(screen.getByText(/External services are not connected/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Connect$/ })).not.toBeInTheDocument();
  });
});
